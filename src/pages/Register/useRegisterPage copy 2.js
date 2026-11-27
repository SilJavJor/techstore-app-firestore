/* ==========================================================================
  Hook: useRegisterPage.js
  Descripción: Encapsula la lógica de estado, validación por capas,
    confirmación de contraseña y modales de funciones no implementadas.
  Autor: Silvio Jorda
  Fecha: 2026-11-04
========================================================================== */

/* ==========================================================================
  Hook: useRegisterPage.js
  Descripción: Encapsula el registro de usuarios en Firebase Authentication
    y la creación de su perfil en la colección "users" de Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  updateProfile,
  deleteUser,
} from 'firebase/auth';
import { auth } from '../../firebase/config';
import { useUsers } from '../../context/Users/UsersContext';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
};

const getAuthErrorMessage = (error) => {
  switch (error?.code) {
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con ese correo electrónico.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/weak-password':
      return 'La contraseña es muy débil (debe tener al menos 6 caracteres).';
    case 'auth/network-request-failed':
      return 'Error de red al conectar con el servicio de autenticación.';
    default:
      return error?.message || 'No se pudo completar el registro.';
  }
};

export function useRegisterPage() {
  const { addUser } = useUsers();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM);
  };

  const handleNotImplemented = (featureName) => {
    setModalConfig({
      show: true,
      title: '¡ Función No Implementada !',
      message: `El registro mediante ${featureName} no se encuentra disponible actualmente en esta versión de desarrollo.`,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = formData.name.trim();
    const normalizedEmail = formData.email.trim().toLowerCase();

    if (!trimmedName || !normalizedEmail || !formData.password) {
      setModalConfig({
        show: true,
        title: '¡ Datos Incompletos !',
        message: 'Completá nombre, correo electrónico y contraseña.',
      });
      return;
    }

    if (formData.password.length < 6) {
      setModalConfig({
        show: true,
        title: '¡ Contraseña Corta !',
        message: 'La contraseña debe tener al menos 6 caracteres.',
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setModalConfig({
        show: true,
        title: '¡ Error de Contraseña !',
        message: 'Las contraseñas ingresadas no coinciden. Por favor, verificá los datos.',
      });
      return;
    }

    if (!formData.acceptTerms) {
      setModalConfig({
        show: true,
        title: '¡ Términos Requeridos !',
        message: 'Debés aceptar los términos y condiciones para registrarte.',
      });
      return;
    }

    let credential = null;

    try {
      setSubmitting(true);

      // 1. Alta en Firebase Authentication
      credential = await createUserWithEmailAndPassword(auth, normalizedEmail, formData.password);

      await updateProfile(credential.user, {
        displayName: trimmedName,
      });

      // 2. Alta en la colección "users" de Firestore con ID = UID de Auth
      const now = new Date().toISOString();
      await addUser({
        uid: credential.user.uid,
        name: trimmedName,
        email: normalizedEmail,
        role: 'user',
        image: '',
        active: true,
        deleted: 0,
        cart: [],
        favorites: [],
        coupons: [],
        createdAt: now,
        updatedAt: null,
        deletedAt: null,
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Cuenta Creada !',
        message: `Tu cuenta para "${normalizedEmail}" fue creada correctamente en TechStore.`,
      });
    } catch (error) {
      console.error('Error en el registro de usuario:', error);

      // Si Auth se creó pero falló Firestore, intentamos limpiar la cuenta huérfana
      if (credential?.user && error?.code?.startsWith('auth/') === false) {
        try {
          await deleteUser(credential.user);
        } catch (cleanupError) {
          console.error('No se pudo revertir la cuenta en Auth:', cleanupError);
        }
      }

      setModalConfig({
        show: true,
        title: '¡ Error en el Registro !',
        message: getAuthErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
  };

  return {
    formData,
    submitting,
    modalConfig,
    handleChange,
    handleReset,
    handleSubmit,
    handleNotImplemented,
    handleCloseModal,
    handleCustomInvalid,
  };
}