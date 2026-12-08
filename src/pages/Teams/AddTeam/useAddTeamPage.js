/* ==========================================================================
  Hook: useAddTeamPage.js
  Descripción: Encapsula estado, subida de foto a ImgBB, validación y alta
    de integrantes del equipo en Firestore. Muestra el botón Volver
    únicamente si se ingresó desde la vista de administración.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// Contexto
import { useTeam } from '../../../context/Teams/TeamsContext';

// Servicio
import { uploadToImgBB } from '../../../services/ApiServiceImgBB/apiServiceUploadImge';

const INITIAL_FORM = {
  name: '',
  role: '',
  email: '',
  linkedin: '',
  github: '',
  bio: '',
  active: true,
};

export function useAddTeamPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const showBackButton = Boolean(location.state?.fromAdmin);

  const { allTeam, addTeamMember } = useTeam();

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
      [name]: name === 'active' ? value === 'true' : value,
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

    const fileInput = document.getElementById('imagen');
    if (fileInput) fileInput.value = '';
  };

  const handleBack = () => {
    navigate('/list-teams');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;

    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });

    if (shouldRedirect) {
      navigate('/list-teams');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = formData.name.trim();
    const trimmedRole = formData.role.trim().replace(/\s+/g, ' ');
    const trimmedEmail = formData.email.trim().toLowerCase();
    const isActive = Boolean(formData.active);

    if (!trimmedName || !trimmedRole || !trimmedEmail) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Por favor, completá los campos obligatorios (Nombre, Rol y Email).',
        redirectOnClose: false,
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      setModalConfig({
        show: true,
        title: '¡ Correo Inválido !',
        message: 'Por favor, ingresá una dirección de correo electrónico válida.',
        redirectOnClose: false,
      });
      return;
    }

    if (!imageFile) {
      setModalConfig({
        show: true,
        title: '¡ Falta Foto de Perfil !',
        message: 'Por favor, seleccioná una foto de perfil para el integrante.',
        redirectOnClose: false,
      });
      return;
    }

    const isDuplicate = (allTeam || []).some(
      (member) =>
        Number(member.deleted) !== 1 &&
        member.active !== false &&
        String(member.email || '').trim().toLowerCase() === trimmedEmail
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Integrante Duplicado !',
        message: `El integrante con el correo "${trimmedEmail}" ya se encuentra registrado.`,
        redirectOnClose: false,
      });
      return;
    }

    try {
      setUploading(true);

      const imageUrl = await uploadToImgBB(imageFile);
      const now = new Date().toISOString();

      await addTeamMember({
        name: trimmedName,
        role: trimmedRole,
        email: trimmedEmail,
        linkedin: formData.linkedin.trim(),
        github: formData.github.trim(),
        bio: formData.bio.trim(),
        image: imageUrl,
        active: isActive,
        deleted: isActive ? 0 : 1,
        createdAt: now,
        updatedAt: null,
        deletedAt: isActive ? null : now,
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Integrante Agregado !',
        message: `"${trimmedName}" se guardó correctamente en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error durante la carga:', error);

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