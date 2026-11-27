/* ==========================================================================
  Hook: useTeamPage.js
  Descripción: Encapsula la lógica de estado, validación por capas,
    reseteo y envío de integrantes a ImgBB para TeamPage.
  Autor: Silvio Jorda
  Fecha: 2026-11-04
========================================================================== */

// Importaciones
/* ==========================================================================
  Hook: useTeamPage.js
  Descripción: Encapsula la lógica de estado, validación, subida de foto
    a ImgBB y alta de integrantes en Firestore para TeamPage.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

import { useState } from 'react';
import { useTeam } from '../../context/Teams/TeamsContext';

export function useTeamPage() {
  const { allTeam, addTeamMember } = useTeam();

  const [formData, setFormData] = useState({
    name: '',
    role: '',
    email: '',
    linkedin: '',
    github: '',
    bio: '',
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
      [name]: value,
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
      name: '',
      role: '',
      email: '',
      linkedin: '',
      github: '',
      bio: '',
    });
    setImageFile(null);

    const fileInput = document.getElementById('imagen');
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
    const trimmedRole = formData.role.trim().replace(/\s+/g, ' ');
    const trimmedEmail = formData.email.trim().toLowerCase();

    if (!trimmedName || !trimmedRole || !trimmedEmail) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Por favor, completá los campos obligatorios (Nombre, Rol y Email).',
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setModalConfig({
        show: true,
        title: '¡ Correo Inválido !',
        message: 'Por favor, ingresá una dirección de correo electrónico válida.',
      });
      return;
    }

    if (!imageFile) {
      setModalConfig({
        show: true,
        title: '¡ Falta Foto de Perfil !',
        message: 'Por favor, seleccioná una foto de perfil para el integrante.',
      });
      return;
    }

    const isDuplicate = allTeam?.some(
      (member) =>
        Number(member.deleted) !== 1 &&
        String(member.email || '').toLowerCase() === trimmedEmail
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Integrante Duplicado !',
        message: `El integrante con el correo "${trimmedEmail}" ya se encuentra registrado.`,
      });
      return;
    }

    try {
      setUploading(true);

      const imageUrl = await uploadToImgBB(imageFile);

      const created = await addTeamMember({
        name: trimmedName,
        role: trimmedRole,
        email: trimmedEmail,
        linkedin: formData.linkedin.trim(),
        github: formData.github.trim(),
        bio: formData.bio.trim(),
        image: imageUrl,
        active: true,
        deleted: 0,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        deletedAt: null,
      });

      setModalConfig({
        show: true,
        title: '¡ Integrante Agregado !',
        message: `"${trimmedName}" se guardó en Firestore (ID: ${created.id}) con su foto en ImgBB.`,
      });

      handleReset();
    } catch (error) {
      console.error('Error durante la carga:', error);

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