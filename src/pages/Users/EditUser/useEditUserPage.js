/* ==========================================================================
  Hook: useEditUserPage.js
  Descripción: Encapsula la carga del usuario por ID/UID desde URL,
    validaciones (incluyendo protección de la cuenta admin propia),
    subida de avatar a ImgBB y actualización en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-12-04
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// Contextos
import { useAuth } from '../../../context/Authentication/AuthContext';
import { useUsers } from '../../../context/Users/UsersContext';

export function useEditUserPage() {
  const { id } = useParams();

  const navigate = useNavigate();

  const { user: currentUser } = useAuth();

  const { allUsers, loadingUsers, updateUser } = useUsers();

  const targetUser = useMemo(
    () => allUsers.find((u) => String(u.id) === String(id)) || null,
    [allUsers, id]
  );

  const isSelfAccount = useMemo(() => {
    if (!targetUser || !currentUser) return false;

    const sameUid = Boolean(currentUser?.uid) && String(targetUser.id) === String(currentUser.uid);

    const sameEmail =
      Boolean(currentUser?.email) &&
      String(targetUser.email || '').toLowerCase() === String(currentUser.email).toLowerCase();

      return sameUid || sameEmail;
  }, [targetUser, currentUser]);

  const initialFormData = useMemo(() => {
    if (!targetUser) {
      return {
        name: '',
        email: '',
        role: 'user',
        image: '',
        active: true,
      };
    }

    const isActive = Number(targetUser.deleted) !== 1 && targetUser.active !== false;

    return {
      name: targetUser.name || '',
      email: targetUser.email || '',
      role: targetUser.role === 'admin' ? 'admin' : 'user',
      image: targetUser.image || '',
      active: isActive,
    };
  }, [targetUser]);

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
    if (targetUser && draftForId === String(targetUser.id) && draftValues) {
      return { ...initialFormData, ...draftValues };
    }

    return initialFormData;
  }, [targetUser, draftForId, draftValues, initialFormData]);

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

    setDraftForId(targetUser ? String(targetUser.id) : null);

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
    navigate('/list-users');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;

    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });

    if (shouldRedirect) {
      navigate('/list-users');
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

    if (!targetUser) return;

    const trimmedName = String(formData.name || '').trim();

    const normalizedEmail = String(formData.email || '').trim().toLowerCase();

    const normalizedRole = formData.role === 'admin' ? 'admin' : 'user';

    const isActive = Boolean(formData.active);

    if (!trimmedName) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Ingresá un nombre para el usuario.',
        redirectOnClose: false,
      });
      return;
    }

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setModalConfig({
        show: true,
        title: '¡ Correo Inválido !',
        message: 'Ingresá un correo electrónico válido.',
        redirectOnClose: false,
      });

      return;
    }

    if (isSelfAccount && (!isActive || normalizedRole !== targetUser.role)) {
      setModalConfig({
        show: true,
        title: '¡ Acción No Permitida !',
        message: 'No podés cambiar tu propio rol ni desactivar tu propia cuenta.',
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

      await updateUser(targetUser.id, {
        name: trimmedName,
        email: normalizedEmail,
        role: normalizedRole,
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
      });

      setDraftForId(null);

      setDraftValues(null);

      setImageFile(null);

      setModalConfig({
        show: true,
        title: '¡ Usuario Actualizado !',
        message: `Los datos de "${normalizedEmail}" se guardaron correctamente.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al actualizar Usuario:', error);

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
    targetUser,
    loadingUsers,
    isSelfAccount,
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