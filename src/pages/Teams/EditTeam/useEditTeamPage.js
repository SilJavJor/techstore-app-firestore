/* ==========================================================================
  Hook: useEditTeamPage.js
  Descripción: Carga el integrante por parámetro de ruta y gestiona su edición
    en Firestore sin exponer el ID en el formulario.
  Autor: Silvio Jorda
  Fecha: 2026-11-27
========================================================================== */

import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTeam } from '../../../context/Teams/TeamsContext';

export function useEditTeamPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { allTeam, loadingTeam, updateTeamMember } = useTeam();

  const targetMember = useMemo(
    () => allTeam.find((m) => String(m.id) === String(id)) || null,
    [allTeam, id]
  );

  const initialFormData = useMemo(() => {
    if (!targetMember) {
      return {
        name: '',
        role: '',
        email: '',
        linkedin: '',
        github: '',
        bio: '',
        image: '',
        active: true,
      };
    }

    const isActive = Number(targetMember.deleted) !== 1 && targetMember.active !== false;
    return {
      name: targetMember.name || '',
      role: targetMember.role || '',
      email: targetMember.email || '',
      linkedin: targetMember.linkedin || '',
      github: targetMember.github || '',
      bio: targetMember.bio || '',
      image: targetMember.image || '',
      active: isActive,
    };
  }, [targetMember]);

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
    if (targetMember && draftForId === String(targetMember.id) && draftValues) {
      return { ...initialFormData, ...draftValues };
    }
    return initialFormData;
  }, [targetMember, draftForId, draftValues, initialFormData]);

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextVal = name === 'active' ? value === 'true' : value;

    setDraftForId(targetMember ? String(targetMember.id) : null);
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

    const fileInput = document.getElementById('imagen');
    if (fileInput) fileInput.value = '';
  };

  const handleBack = () => {
    navigate('/teams');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;
    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });
    if (shouldRedirect) {
      navigate('/teams');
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
    if (!targetMember) return;

    const trimmedName = String(formData.name || '').trim();
    const trimmedRole = String(formData.role || '').trim().replace(/\s+/g, ' ');
    const trimmedEmail = String(formData.email || '').trim().toLowerCase();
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

    const isDuplicate = allTeam?.some(
      (member) =>
        Number(member.deleted) !== 1 &&
        String(member.email || '').trim().toLowerCase() === trimmedEmail &&
        String(member.id) !== String(targetMember.id)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Integrante Duplicado !',
        message: `Ya existe otro integrante activo con el correo "${trimmedEmail}".`,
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

      await updateTeamMember(targetMember.id, {
        name: trimmedName,
        role: trimmedRole,
        email: trimmedEmail,
        linkedin: String(formData.linkedin || '').trim(),
        github: String(formData.github || '').trim(),
        bio: String(formData.bio || '').trim(),
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
        updatedAt: now,
        deletedAt: isActive ? null : targetMember.deletedAt || now,
      });

      setDraftForId(null);
      setDraftValues(null);
      setImageFile(null);

      setModalConfig({
        show: true,
        title: '¡ Integrante Actualizado !',
        message: `Los datos de "${trimmedName}" se guardaron en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al actualizar integrante:', error);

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
    targetMember,
    loadingTeam,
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