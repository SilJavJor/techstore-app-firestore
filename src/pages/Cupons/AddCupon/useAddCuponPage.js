/* ==========================================================================
  Hook: useAddCuponPage.js
  Descripción: Encapsula estado, subida a ImgBB, validación y alta de cupones
    en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

// Importaciones
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Contexto
import { useCupons } from '../../../context/Cupons/CuponsContext';

// Servicio
import { uploadToImgBB } from '../../../services/ApiServiceImgBB/apiServiceUploadImge';

const INITIAL_FORM = {
  identifier: '',
  description: '',
  image: '',
  expiration: '',
  active: true,
};

export function useAddCuponPage() {
  const navigate = useNavigate();

  const { allCupons, addCupon } = useCupons();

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

    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'identifier'
          ? value.toUpperCase()
          : name === 'active'
          ? value === 'true'
          : value,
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
    setFormData(INITIAL_FORM);

    setImageFile(null);

    const fileInput = document.getElementById('archiveImage');

    if (fileInput) fileInput.value = '';
  };

  const handleBack = () => {
    navigate('/cupons');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;

    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });

    if (shouldRedirect) {
      navigate('/cupons');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedIdentifier = String(formData.identifier || '').trim().toUpperCase();

    const isActive = Boolean(formData.active);

    if (!trimmedIdentifier) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El identificador del cupón no puede estar vacío.',
        redirectOnClose: false,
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
        message: `Ya existe un cupón activo con el identificador "${trimmedIdentifier}".`,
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

      await addCupon({
        identifier: trimmedIdentifier,
        description: String(formData.description || '').trim(),
        image: resolvedImage,
        expiration: formData.expiration ? String(formData.expiration).trim() : null,
        active: isActive,
        deleted: isActive ? 0 : 1,
        createdAt: now,
        updatedAt: null,
        deletedAt: isActive ? null : now,
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Cupón Creado !',
        message: `El cupón "${trimmedIdentifier}" se guardó correctamente en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al crear cupón:', error);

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