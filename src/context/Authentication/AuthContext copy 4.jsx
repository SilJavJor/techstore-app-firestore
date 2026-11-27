/* ==========================================================================
  Componente AuthContext.jsx
  Descripcion: 
  Autor: Silvio Jorda 
  Date: 2026-09-30
========================================================================== */

/* ==========================================================================
  Componente AuthContext.jsx
  Descripción: Contexto de autenticación y autorización integrado con
    Firebase Authentication y la colección `users` en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-24
========================================================================== */

/* ==========================================================================
  Componente AuthContext.jsx
  Descripción: Contexto de autenticación y autorización integrado con
    Firebase Authentication y la colección `users` en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Componente AuthContext.jsx
  Descripción: Contexto de autenticación y autorización integrado con
    Firebase Authentication y la colección `users` en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Hook: useRegisterPage.js
  Descripción: Encapsula el registro de usuarios en Firebase Auth y Firestore
    a través de AuthContext, sincronizando también el listado de usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

// Importaciones
import { useState } from 'react';
import { useAuth } from '../../context/Authentication/AuthContext';

// Contexto
import { useUsers } from '../../context/Users/UsersContext';

const INITIAL_FORM = { name: '', email: '', password: '', confirmPassword: '', acceptTerms: false,};

export function useRegisterPage() {
  const { register } = useAuth();
  
  const { loadUsers } = useUsers();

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

    try {
      setSubmitting(true);

      const result = await register({
        name: trimmedName,
        email: normalizedEmail,
        password: formData.password,
        image: '',
      });

      if (!result.success) {
        setModalConfig({
          show: true,
          title: '¡ Error en el Registro !',
          message: result.error || 'No se pudo completar el registro.',
        });
        return;
      }

      if (loadUsers) {
        await loadUsers();
      }

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Cuenta Creada !',
        message: `Tu cuenta para "${normalizedEmail}" fue creada correctamente en TechStore.`,
      });
    } catch (error) {
      console.error('Error inesperado en el registro:', error);

      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: error.message || 'Ocurrió un error inesperado al registrar la cuenta.',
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