/* ==========================================================================
  Hook: useAddCategoryPage.js
  Descripción: Encapsula estado, subida de imagen a ImgBB, validación y alta
    de categorías en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-30
========================================================================== */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCategories } from '../../../context/Categories/CategoriesContext';

const INITIAL_FORM = {
  name: '',
  slug: '',
  description: '',
  image: '',
  active: true,
};

const formatSlug = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w-]+/g, '');

export function useAddCategoryPage() {
  const navigate = useNavigate();
  const { allCategories, addCategory } = useCategories();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'name') {
      setFormData((prev) => ({
        ...prev,
        name: value,
        slug: formatSlug(value),
      }));
    } else if (name === 'slug') {
      setFormData((prev) => ({
        ...prev,
        slug: formatSlug(value),
      }));
    } else if (name === 'active') {
      setFormData((prev) => ({
        ...prev,
        active: value === 'true',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM);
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
          String(cat.slug || '').trim().toLowerCase() === trimmedSlug)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Categoría Duplicada !',
        message: `Ya existe una categoría activa con el nombre "${trimmedName}" o el slug "${trimmedSlug}".`,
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

      await addCategory({
        name: trimmedName,
        slug: trimmedSlug,
        description: String(formData.description || '').trim(),
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
        createdAt: now,
        updatedAt: null,
        deletedAt: isActive ? null : now,
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Categoría Creada !',
        message: `La categoría "${trimmedName}" se guardó correctamente en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al guardar la categoría:', error);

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
    formData,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleReset,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  };
}