/* ==========================================================================
  Hook: useCuponsPage.js
  Descripción: Gestiona listado, búsqueda, alta, edición, borrado lógico,
    restauración, borrado físico, carga seed y limpieza masiva de cupones.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { useState } from 'react';
import { useCupons } from '../../context/Cupons/CuponsContext';

export function useCuponPage() {
  const { allCupons, addCupon } = useCupons();

  const [formData, setFormData] = useState({
    identifier: '',
    description: '',
    image: '',
    expiration: '',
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

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'identifier' ? value.toUpperCase() : value,
    }));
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
      identifier: '',
      description: '',
      image: '',
      expiration: '',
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

    const trimmedIdentifier = formData.identifier.trim().toUpperCase();

    if (!trimmedIdentifier) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El identificador del cupón no puede estar vacío.',
      });
      return;
    }

    const isDuplicate = allCupons?.some(
      (c) =>
        Number(c.deleted) !== 1 &&
        String(c.identifier || '').trim().toUpperCase() === trimmedIdentifier
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Cupón Duplicado !',
        message: `El cupón con identificador "${trimmedIdentifier}" ya existe.`,
      });
      return;
    }

    let imageUrl = formData.image.trim();

    try {
      setUploading(true);

      if (imageFile) {
        imageUrl = await uploadToImgBB(imageFile);
      }

      const created = await addCupon({
        identifier: trimmedIdentifier,
        description: formData.description.trim(),
        image: imageUrl,
        expiration: formData.expiration ? formData.expiration : null,
        active: true,
        deleted: 0,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        deletedAt: null,
      });

      setModalConfig({
        show: true,
        title: '¡ Cupón Agregado !',
        message: `El cupón "${trimmedIdentifier}" se guardó en Firestore (ID: ${created.id}).`,
      });

      handleReset();
    } catch (error) {
      console.error('Error al guardar el cupón:', error);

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