/* ==========================================================================
  Hook: useAddCuponPage.js
  Descripción: Encapsula estado, subida a ImgBB, validación y alta de cupones
    en Cloud Firestore. Muestra el botón Volver únicamente si se ingresó
    desde la vista de administración.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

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
  const location = useLocation();

  const showBackButton = Boolean(location.state?.fromAdmin);

  const { allCupons, addCupon } = useCupons();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const previewUrlRef = useRef('');

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const clearLocalPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
    setImagePreviewUrl('');
  };

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    e.target.setCustomValidity('');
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
    clearLocalPreview();

    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const objectUrl = URL.createObjectURL(file);
      previewUrlRef.current = objectUrl;
      setImageFile(file);
      setImagePreviewUrl(objectUrl);
    } else {
      setImageFile(null);
    }
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM);
    setImageFile(null);
    clearLocalPreview();

    const fileInput = document.getElementById('archiveImage');
    if (fileInput) fileInput.value = '';
  };

  const handleBack = () => {
    navigate('/list-cupons');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;

    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });

    if (shouldRedirect) {
      navigate('/list-cupons');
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

    const isDuplicate = (allCupons || []).some(
      (c) =>
        Number(c.deleted) !== 1 &&
        c.active !== false &&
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

    if (!imageFile && resolvedImage && !/^(https?:\/\/|\.{0,2}\/).+/i.test(resolvedImage)) {
      setModalConfig({
        show: true,
        title: '¡ Ruta o URL Inválida !',
        message: 'Ingresá una URL válida (http:// o https://) o una ruta local (./ o ../).',
        redirectOnClose: false,
      });
      return;
    }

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
    imagePreviewUrl,
    uploading,
    showBackButton,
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