/* ==========================================================================
  Hook: useEditBrandPage.js
  Descripción: Carga la marca por parámetro de ruta y gestiona su edición
    en Firestore sin exponer el ID en el formulario.
  Autor: Silvio Jorda
  Fecha: 2026-11-30
========================================================================== */

import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBrands } from '../../../context/Brands/BrandsContext';

const formatSlug = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w-]+/g, '');

export function useEditBrandPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { allBrands, loadingBrands, updateBrand } = useBrands();

  const targetBrand = useMemo(
    () => allBrands.find((b) => String(b.id) === String(id)) || null,
    [allBrands, id]
  );

  const initialFormData = useMemo(() => {
    if (!targetBrand) {
      return {
        name: '',
        slug: '',
        description: '',
        image: '',
        active: true,
      };
    }

    const isActive = Number(targetBrand.deleted) !== 1 && targetBrand.active !== false;
    return {
      name: targetBrand.name || '',
      slug: targetBrand.slug || '',
      description: targetBrand.description || '',
      image: targetBrand.image || '',
      active: isActive,
    };
  }, [targetBrand]);

  const [draftForId, setDraftForId] = useState(null);
  const [draftValues, setDraftValues] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  const formData = useMemo(() => {
    if (targetBrand && draftForId === String(targetBrand.id) && draftValues) {
      return { ...initialFormData, ...draftValues };
    }
    return initialFormData;
  }, [targetBrand, draftForId, draftValues, initialFormData]);

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    let nextPatch;
    if (name === 'name') {
      nextPatch = {
        name: value,
        slug: formatSlug(value),
      };
    } else if (name === 'slug') {
      nextPatch = { slug: formatSlug(value) };
    } else if (name === 'active') {
      nextPatch = { active: value === 'true' };
    } else {
      nextPatch = { [name]: value };
    }

    setDraftForId(targetBrand ? String(targetBrand.id) : null);
    setDraftValues((prev) => ({
      ...(prev || {}),
      ...nextPatch,
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
  };

  const handleRestoreOriginal = () => {
    setDraftForId(null);
    setDraftValues(null);
    setImageFile(null);

    const fileInput = document.getElementById('archiveImage');
    if (fileInput) fileInput.value = '';
  };

  const handleBack = () => {
    navigate('/list-brands');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;
    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });
    if (shouldRedirect) {
      navigate('/list-brands');
    }
  };

  const uploadToImgBB = async (file) => {
    const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
    if (!apiKey) {
      throw new Error('La API Key de ImgBB no está definida en el archivo .env');
    }

    const uploadData = new FormData();
    uploadData.append('image', file);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: 'POST',
      body: uploadData,
    });

    const data = await response.json();
    if (!response.ok || !data?.success) {
      throw new Error(data?.error?.message || 'Error al subir la imagen a ImgBB.');
    }

    return data.data?.display_url || data.data?.url || '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetBrand) return;

    const trimmedName = String(formData.name || '').trim();
    const trimmedSlug = formatSlug(formData.slug);
    const isActive = Boolean(formData.active);

    if (!trimmedName || !trimmedSlug) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El nombre y el slug de la marca no pueden estar vacíos.',
        redirectOnClose: false,
      });
      return;
    }

    const isDuplicate = allBrands?.some(
      (b) =>
        Number(b.deleted) !== 1 &&
        (String(b.name || '').trim().toLowerCase() === trimmedName.toLowerCase() ||
          String(b.slug || '').trim().toLowerCase() === trimmedSlug) &&
        String(b.id) !== String(targetBrand.id)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Marca Duplicada !',
        message: `Ya existe otra marca activa con el nombre "${trimmedName}" o el slug "${trimmedSlug}".`,
        redirectOnClose: false,
      });
      return;
    }

    let resolvedImage = String(formData.image || '').trim();

    try {
      setUploading(true);

      if (imageFile) {
        resolvedImage = await uploadToImgBB(imageFile);
      }

      const now = new Date().toISOString();

      await updateBrand(targetBrand.id, {
        name: trimmedName,
        slug: trimmedSlug,
        description: String(formData.description || '').trim(),
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
        updatedAt: now,
        deletedAt: isActive ? null : targetBrand.deletedAt || now,
      });

      setDraftForId(null);
      setDraftValues(null);
      setImageFile(null);

      setModalConfig({
        show: true,
        title: '¡ Marca Actualizada !',
        message: `Los datos de la marca "${trimmedName}" se guardaron en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al actualizar la marca:', error);

      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: `Ocurrió un error: ${error.message}`,
        redirectOnClose: false,
      });
    } finally {
      setUploading(false);
    }
  };

  return {
    targetBrand,
    loadingBrands,
    formData,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleRestoreOriginal,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  };
}