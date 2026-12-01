/* ==========================================================================
  Hook: useEditCuponPage.js
  Descripción: Carga el cupón por parámetro de ruta y gestiona su edición
    en Firestore sin exponer el ID en el formulario.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

/* ==========================================================================
  Hook: useEditCuponPage.js
  Descripción: Carga el cupón por parámetro de ruta y gestiona su edición
    en Firestore sin exponer el ID en el formulario.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCupons } from '../../../context/Cupons/CuponsContext';

export function useEditCuponPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { allCupons, loadingCupons, updateCupon } = useCupons();

  const targetCupon = useMemo(
    () => allCupons.find((c) => String(c.id) === String(id)) || null,
    [allCupons, id]
  );

  const initialFormData = useMemo(() => {
    if (!targetCupon) {
      return {
        identifier: '',
        description: '',
        image: '',
        expiration: '',
        active: true,
      };
    }

    const isActive = Number(targetCupon.deleted) !== 1 && targetCupon.active !== false;
    return {
      identifier: targetCupon.identifier || '',
      description: targetCupon.description || '',
      image: targetCupon.image || '',
      expiration: targetCupon.expiration || '',
      active: isActive,
    };
  }, [targetCupon]);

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
    if (targetCupon && draftForId === String(targetCupon.id) && draftValues) {
      return { ...initialFormData, ...draftValues };
    }
    return initialFormData;
  }, [targetCupon, draftForId, draftValues, initialFormData]);

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextVal =
      name === 'identifier'
        ? value.toUpperCase()
        : name === 'active'
        ? value === 'true'
        : value;

    setDraftForId(targetCupon ? String(targetCupon.id) : null);
    setDraftValues((prev) => ({
      ...(prev || {}),
      [name]: nextVal,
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
    navigate('/cupons');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;
    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });
    if (shouldRedirect) {
      navigate('/cupons');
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
    if (!targetCupon) return;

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
        String(c.identifier || '').trim().toUpperCase() === trimmedIdentifier &&
        String(c.id) !== String(targetCupon.id)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Cupón Duplicado !',
        message: `Ya existe otro cupón activo con el identificador "${trimmedIdentifier}".`,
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

      await updateCupon(targetCupon.id, {
        identifier: trimmedIdentifier,
        description: String(formData.description || '').trim(),
        image: resolvedImage,
        expiration: formData.expiration ? String(formData.expiration).trim() : null,
        active: isActive,
        deleted: isActive ? 0 : 1,
      });

      setDraftForId(null);
      setDraftValues(null);
      setImageFile(null);

      setModalConfig({
        show: true,
        title: '¡ Cupón Actualizado !',
        message: `Los datos del cupón "${trimmedIdentifier}" se guardaron en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al actualizar cupón:', error);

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
    targetCupon,
    loadingCupons,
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