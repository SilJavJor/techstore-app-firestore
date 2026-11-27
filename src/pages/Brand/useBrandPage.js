/* ==========================================================================
  Hook: useBrandPage.js
  Descripcion: Encapsula la lógica de estado, validación y envío de Marcas.
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */

// Importaciones
/* ==========================================================================
  Hook: useBrandPage.js
  Descripción: Encapsula la lógica de estado, subida de imagen a ImgBB,
    validación y alta de Marcas en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

import { useState } from 'react';
import { useBrands } from '../../context/Brands/BrandsContext';

export function useBrandPage() {
  const { allBrands, addBrand } = useBrands();

  const [formData, setFormData] = useState({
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
      const generatedSlug = value
        .toLowerCase()
        .trim()
        .replace(/[^\w-]+/g, '');

      setFormData((prev) => ({
        ...prev,
        name: value,
        slug: generatedSlug,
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
    setFormData({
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

    const trimmedName = formData.name.trim();
    const trimmedSlug = formData.slug.trim().toLowerCase();

    if (!trimmedName || !trimmedSlug) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El nombre y el slug de la marca no pueden estar vacíos.',
      });
      return;
    }

    const isDuplicate = allBrands?.some(
      (b) =>
        Number(b.deleted) !== 1 &&
        (String(b.name || '').toLowerCase() === trimmedName.toLowerCase() ||
          String(b.slug || '').toLowerCase() === trimmedSlug)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Marca Duplicada !',
        message: `La marca "${trimmedName}" o el slug "${trimmedSlug}" ya existen.`,
      });
      return;
    }

    let imageUrl = formData.image.trim();

    try {
      setUploading(true);

      if (imageFile) {
        imageUrl = await uploadToImgBB(imageFile);
      }

      const newBrandData = {
        name: trimmedName,
        slug: trimmedSlug,
        description: formData.description.trim(),
        image: imageUrl,
        active: true,
        deleted: 0,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        deletedAt: null,
      };

      const created = await addBrand(newBrandData);

      setModalConfig({
        show: true,
        title: '¡ Marca Agregada !',
        message: `La marca "${trimmedName}" se guardó en Firestore (ID: ${created.id}).`,
      });

      handleReset();
    } catch (error) {
      console.error('Error al guardar la marca:', error);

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
    formData,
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