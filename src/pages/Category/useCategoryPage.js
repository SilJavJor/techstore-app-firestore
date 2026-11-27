/* ==========================================================================
  Hook: useCategoryPage.js
  Descripción: Encapsula la lógica de estado, validación por capas,
    duplicados y envío a ImgBB para el alta de categorías.
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */

// Importaciones
/* ==========================================================================
  Hook: useCategoryPage.js
  Descripción: Encapsula la lógica de estado, subida de imagen a ImgBB,
    validación y alta de Categorías en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

import { useState } from 'react';
import { useCategories } from '../../context/Categories/CategoriesContext';

const formatSlug = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function useCategoryPage() {
  const { allCategories, addCategory } = useCategories();

  const [categoryData, setCategoryData] = useState({
    name: '',
    slug: '',
    description: '',
    image: '',
  });

  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const closeModal = () => setModalConfig({ show: false, title: '', message: '' });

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
      setCategoryData((prev) => ({
        ...prev,
        name: value,
        slug: formatSlug(value),
      }));
    } else if (name === 'slug') {
      setCategoryData((prev) => ({
        ...prev,
        slug: formatSlug(value),
      }));
    } else {
      setCategoryData((prev) => ({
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
    setCategoryData({
      name: '',
      slug: '',
      description: '',
      image: '',
    });
    setImageFile(null);

    const fileInput = document.getElementById('archiveImage');
    if (fileInput) fileInput.value = '';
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

    const trimmedName = categoryData.name.trim();
    const trimmedSlug = formatSlug(categoryData.slug || trimmedName);

    if (!trimmedName || !trimmedSlug) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El nombre de la categoría y su slug no pueden estar vacíos.',
      });
      return;
    }

    const isDuplicate = allCategories?.some(
      (c) =>
        Number(c.deleted) !== 1 &&
        (String(c.name || '').toLowerCase() === trimmedName.toLowerCase() ||
          String(c.slug || '').toLowerCase() === trimmedSlug)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Categoría Duplicada !',
        message: `La categoría "${trimmedName}" o el slug "${trimmedSlug}" ya existen en el sistema.`,
      });
      return;
    }

    let imageUrl = categoryData.image.trim();

    try {
      setUploading(true);

      if (imageFile) {
        imageUrl = await uploadToImgBB(imageFile);
      }

      const newCategoryData = {
        name: trimmedName,
        slug: trimmedSlug,
        description: categoryData.description.trim(),
        image: imageUrl,
        active: true,
        deleted: 0,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        deletedAt: null,
      };

      const created = await addCategory(newCategoryData);

      setModalConfig({
        show: true,
        title: '¡ Categoría Registrada !',
        message: `La categoría "${trimmedName}" se guardó en Firestore (ID: ${created.id}).`,
      });

      handleReset();
    } catch (error) {
      console.error('Error al guardar la categoría:', error);

      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: `Ocurrió un error: ${error.message}`,
      });
    } finally {
      setUploading(false);
    }
  };

  return {
    categoryData,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleReset,
    handleSubmit,
    handleCustomInvalid,
  };
}