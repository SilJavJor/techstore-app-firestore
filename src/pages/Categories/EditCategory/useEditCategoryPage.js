/* ==========================================================================
  Hook: useEditCategoryPage.js
  Descripción: Carga la categoría por parámetro de ruta y gestiona su edición
    en Firestore sin exponer el ID en el formulario.
  Autor: Silvio Jorda
  Fecha: 2026-11-30
========================================================================== */

import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCategories } from '../../../context/Categories/CategoriesContext';

const formatSlug = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w-]+/g, '');

export function useEditCategoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { allCategories, loadingCategories, updateCategory } = useCategories();

  const targetCategory = useMemo(
    () => (allCategories || []).find((cat) => String(cat.id) === String(id)) || null,
    [allCategories, id]
  );

  const initialFormData = useMemo(() => {
    if (!targetCategory) {
      return {
        name: '',
        slug: '',
        description: '',
        image: '',
        active: true,
      };
    }

    const isActive = Number(targetCategory.deleted) !== 1 && targetCategory.active !== false;
    return {
      name: targetCategory.name || '',
      slug: targetCategory.slug || '',
      description: targetCategory.description || '',
      image: targetCategory.image || '',
      active: isActive,
    };
  }, [targetCategory]);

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
    if (targetCategory && draftForId === String(targetCategory.id) && draftValues) {
      return { ...initialFormData, ...draftValues };
    }
    return initialFormData;
  }, [targetCategory, draftForId, draftValues, initialFormData]);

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

    setDraftForId(targetCategory ? String(targetCategory.id) : null);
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
    navigate('/list-categories');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;
    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });
    if (shouldRedirect) {
      navigate('/list-categories');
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
    if (!targetCategory) return;

    const trimmedName = String(formData.name || '').trim();
    const trimmedSlug = formatSlug(formData.slug);
    const isActive = Boolean(formData.active);

    if (!trimmedName || !trimmedSlug) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El nombre y el slug de la categoría no pueden estar vacíos.',
        redirectOnClose: false,
      });
      return;
    }

    const isDuplicate = (allCategories || []).some(
      (cat) =>
        Number(cat.deleted) !== 1 &&
        (String(cat.name || '').trim().toLowerCase() === trimmedName.toLowerCase() ||
          String(cat.slug || '').trim().toLowerCase() === trimmedSlug) &&
        String(cat.id) !== String(targetCategory.id)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Categoría Duplicada !',
        message: `Ya existe otra categoría activa con el nombre "${trimmedName}" o el slug "${trimmedSlug}".`,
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

      await updateCategory(targetCategory.id, {
        name: trimmedName,
        slug: trimmedSlug,
        description: String(formData.description || '').trim(),
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
        updatedAt: now,
        deletedAt: isActive ? null : targetCategory.deletedAt || now,
      });

      setDraftForId(null);
      setDraftValues(null);
      setImageFile(null);

      setModalConfig({
        show: true,
        title: '¡ Categoría Actualizada !',
        message: `Los datos de la categoría "${trimmedName}" se guardaron en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al actualizar la categoría:', error);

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
    targetCategory,
    loadingCategories,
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