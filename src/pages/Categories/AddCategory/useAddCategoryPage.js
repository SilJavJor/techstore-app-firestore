/* ==========================================================================
  Hook: useAddCategoryPage.js
  Descripción: Encapsula estado, subida de imagen a ImgBB, validación y alta
    de categorías en Cloud Firestore. Muestra el botón Volver únicamente si se
    ingresó desde la vista de administración.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// Contexto
import { useCategories } from '../../../context/Categories/CategoriesContext';

// Servicio
import { uploadToImgBB } from '../../../services/ApiServiceImgBB/apiServiceUploadImge';

const INITIAL_FORM = {
  name: '',
  slug: '',
  description: '',
  image: '',
  active: true,
};

const formatSlug = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');

export function useAddCategoryPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const showBackButton = Boolean(location.state?.fromAdmin);

  const { allCategories, addCategory } = useCategories();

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

    if (name === 'name') {
      setFormData((prev) => ({
        ...prev,
        name: value,
        slug: formatSlug(value),
      }));
    } else if (name === 'slug') {
      setFormData((prev) => ({
        ...prev,
        slug: formatSlug(value),
      }));
    } else if (name === 'active') {
      setFormData((prev) => ({
        ...prev,
        active: value === 'true',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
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
    navigate('/list-categories');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;

    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });

    if (shouldRedirect) {
      navigate('/list-categories');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = String(formData.name || '').trim();
    const trimmedSlug = formatSlug(formData.slug);
    const isActive = Boolean(formData.active);

    if (!trimmedName || !trimmedSlug) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El nombre y el slug de la categoría no pueden estar vacíos.',
        redirectOnClose: false,
      });
      return;
    }

    const isDuplicate = (allCategories || []).some(
      (cat) =>
        Number(cat.deleted) !== 1 &&
        cat.active !== false &&
        (String(cat.name || '').trim().toLowerCase() === trimmedName.toLowerCase() ||
          String(cat.slug || '').trim().toLowerCase() === trimmedSlug)
    );

    if (isDuplicate) {
      setModalConfig({
        show: true,
        title: '¡ Categoría Duplicada !',
        message: `Ya existe una categoría activa con el nombre "${trimmedName}" o el slug "${trimmedSlug}".`,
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

      await addCategory({
        name: trimmedName,
        slug: trimmedSlug,
        description: String(formData.description || '').trim(),
        image: resolvedImage,
        active: isActive,
        deleted: isActive ? 0 : 1,
        createdAt: now,
        updatedAt: null,
        deletedAt: isActive ? null : now,
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Categoría Creada !',
        message: `La categoría "${trimmedName}" se guardó correctamente en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al guardar la categoría:', error);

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