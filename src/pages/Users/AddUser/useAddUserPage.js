/* ==========================================================================
  Hook: useAddUserPage.js
  Descripción: Encapsula la lógica de estado, subida de avatar a ImgBB,
    validación y alta de nuevos usuarios en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

// Importaciones
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Contextos
import { useUsers } from '../../../context/Users/UsersContext';

const INITIAL_FORM = {
  id: '',
  name: '',
  email: '',
  role: 'user',
  image: '',
  active: true,
};

export function useAddUserPage() {
  const navigate = useNavigate();

  const { allUsers, addUser } = useUsers();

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
      [name]: name === 'active' ? value === 'true' : value,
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

    const trimmedName = String(formData.name || '').trim();
    const normalizedEmail = String(formData.email || '').trim().toLowerCase();
    const normalizedRole = formData.role === 'admin' ? 'admin' : 'user';
    const customUid = String(formData.id || '').trim();
    const isActive = Boolean(formData.active);

    if (!trimmedName) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Ingresá el nombre y apellido del usuario.',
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

    const emailExists = allUsers?.some(
      (u) => String(u.email || '').trim().toLowerCase() === normalizedEmail
    );

    if (emailExists) {
      setModalConfig({
        show: true,
        title: '¡ Usuario Duplicado !',
        message: `Ya existe un usuario registrado con el correo "${normalizedEmail}".`,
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

      await addUser({
        ...(customUid ? { id: customUid } : {}),
        name: trimmedName,
        email: normalizedEmail,
        role: normalizedRole,
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
        cart: [],
        favorites: [],
        coupons: [],
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Usuario Creado !',
        message: `Se creó el perfil de "${normalizedEmail}". Recordá verificar también su acceso en Firebase Authentication si iniciará sesión.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al crear usuario:', error);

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