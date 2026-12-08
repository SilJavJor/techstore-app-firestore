/* ==========================================================================
  Hook: useAddUserPage.js
  Descripción: Encapsula la lógica de estado, subida de avatar a ImgBB,
    validación y alta de nuevos usuarios en Firestore. Muestra el botón Volver
    únicamente si se ingresó desde la vista de administración.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// Contextos
import { useUsers } from '../../../context/Users/UsersContext';

// Servicio
import { uploadToImgBB } from '../../../services/ApiServiceImgBB/apiServiceUploadImge';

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
  const location = useLocation();

  const showBackButton = Boolean(location.state?.fromAdmin);

  const { allUsers, addUser } = useUsers();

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

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      setModalConfig({
        show: true,
        title: '¡ Correo Inválido !',
        message: 'Ingresá un correo electrónico válido.',
        redirectOnClose: false,
      });
      return;
    }

    const emailExists = (allUsers || []).some(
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
        createdAt: now,
        updatedAt: null,
        deletedAt: isActive ? null : now,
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