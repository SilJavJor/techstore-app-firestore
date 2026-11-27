/* ==========================================================================
  Hook: useCuponPage.js
  Descripción: Encapsula la lógica de estado, subida de imagen a ImgBB,
    validación y alta de Cupones en Firestore (estilo BrandPage).
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { useState, useMemo } from 'react';
import { useCupons } from '../../context/Cupons/CuponsContext';
//import seedCuponsData from '../../data/cupons.json';

const EMPTY_FORM = {
  identifier: '',
  description: '',
  image: '',
  expiration: '',
  active: true,
};

export function useCuponsPage() {
  const {
    cupons,
    allCupons,
    deletedCupons,
    loadingCupons,
    errorCupons,
    loadCupons,
    addCupon,
    updateCupon,
    softDeleteCupon,
    restoreCupon,
    hardDeleteCupon,
    clearCupons,
    seedAllCupons,
    resetCupons,
  } = useCupons();

  const [statusFilter, setStatusFilter] = useState('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingCupon, setEditingCupon] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState('');

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const filteredCupons = useMemo(() => {
    return allCupons.filter((c) => {
      const isDeleted = Number(c.deleted) === 1 || c.active === false;

      if (statusFilter === 'active' && isDeleted) return false;
      if (statusFilter === 'deleted' && !isDeleted) return false;

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchesIdentifier = (c.identifier || '').toLowerCase().includes(q);
        const matchesDescription = (c.description || '').toLowerCase().includes(q);
        const matchesId = (c.id || '').toLowerCase().includes(q);
        if (!matchesIdentifier && !matchesDescription && !matchesId) return false;
      }

      return true;
    });
  }, [allCupons, statusFilter, searchTerm]);

  const openCreateForm = (templateCupon = null) => {
    setEditingCupon(null);
    setFormData(
      templateCupon
        ? {
            identifier: '',
            description: templateCupon.description || '',
            image: templateCupon.image || '',
            expiration: templateCupon.expiration || '',
            active: true,
          }
        : EMPTY_FORM
    );
    setImageFile(null);
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (targetCupon) => {
    const isActive = Number(targetCupon.deleted) !== 1 && targetCupon.active !== false;
    setEditingCupon(targetCupon);
    setFormData({
      identifier: targetCupon.identifier || '',
      description: targetCupon.description || '',
      image: targetCupon.image || '',
      expiration: targetCupon.expiration || '',
      active: isActive,
    });
    setImageFile(null);
    setFormError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingCupon(null);
    setFormData(EMPTY_FORM);
    setImageFile(null);
    setFormError('');
  };

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: field === 'identifier' ? String(value).toUpperCase() : value,
    }));
    if (formError) setFormError('');
  };

  const handleImageFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
    if (formError) setFormError('');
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

  const handleSaveCupon = async (e) => {
    e.preventDefault();
    const trimmedIdentifier = String(formData.identifier || '').trim().toUpperCase();
    const trimmedDescription = String(formData.description || '').trim();
    const normalizedExpiration = formData.expiration ? String(formData.expiration).trim() : null;
    const isActive = Boolean(formData.active);

    if (!trimmedIdentifier) {
      setFormError('Ingresá un identificador para el cupón.');
      return;
    }

    const duplicate = allCupons.some(
      (c) =>
        Number(c.deleted) !== 1 &&
        String(c.identifier || '').trim().toUpperCase() === trimmedIdentifier &&
        (!editingCupon || String(c.id) !== String(editingCupon.id))
    );

    if (duplicate) {
      setFormError(`Ya existe un cupón activo con el identificador "${trimmedIdentifier}".`);
      return;
    }

    try {
      let resolvedImage = String(formData.image || '').trim();

      if (imageFile) {
        setUploadingImage(true);
        resolvedImage = await uploadToImgBB(imageFile);
        setUploadingImage(false);
      }

      if (editingCupon) {
        setProcessingId(editingCupon.id);
        await updateCupon(editingCupon.id, {
          identifier: trimmedIdentifier,
          description: trimmedDescription,
          image: resolvedImage,
          expiration: normalizedExpiration,
          active: isActive,
          deleted: isActive ? 0 : 1,
        });
        closeForm();
        setModalConfig({
          show: true,
          title: '¡ Cupón Actualizado !',
          message: `El cupón "${trimmedIdentifier}" se actualizó correctamente en Firestore.`,
        });
      } else {
        setBulkBusy(true);
        const created = await addCupon({
          identifier: trimmedIdentifier,
          description: trimmedDescription,
          image: resolvedImage,
          expiration: normalizedExpiration,
          active: isActive,
          deleted: isActive ? 0 : 1,
          createdAt: new Date().toISOString(),
          updatedAt: null,
          deletedAt: null,
        });
        closeForm();
        setModalConfig({
          show: true,
          title: '¡ Cupón Agregado !',
          message: `El cupón "${trimmedIdentifier}" se guardó en Firestore (ID: ${created.id}).`,
        });
      }
    } catch (err) {
      setUploadingImage(false);
      setFormError(err.message || 'No se pudo guardar el cupón.');
    } finally {
      setProcessingId(null);
      setBulkBusy(false);
    }
  };

  const handleSoftDelete = async (targetCupon) => {
    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) al cupón "${targetCupon.identifier}"?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetCupon.id);
      await softDeleteCupon(targetCupon.id);
      setModalConfig({
        show: true,
        title: '¡ Baja Lógica Aplicada !',
        message: `El cupón "${targetCupon.identifier}" fue movido a la papelera.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo dar de baja el cupón.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestore = async (targetCupon) => {
    const confirmed = window.confirm(
      `¿Restaurar el cupón "${targetCupon.identifier}" (active = true, deleted = 0)?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetCupon.id);
      await restoreCupon(targetCupon.id);
      setModalConfig({
        show: true,
        title: '¡ Cupón Restaurado !',
        message: `El cupón "${targetCupon.identifier}" volvió a estado activo.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo restaurar el cupón.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleHardDelete = async (targetCupon) => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Eliminar FÍSICAMENTE de Firestore el cupón "${targetCupon.identifier}"?\n\nEsta acción es irreversible.`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetCupon.id);
      await hardDeleteCupon(targetCupon.id);
      setModalConfig({
        show: true,
        title: '¡ Cupón Eliminado !',
        message: `El cupón "${targetCupon.identifier}" fue eliminado definitivamente de Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo eliminar el cupón.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSeedCupons = async () => {
    const confirmed = window.confirm(
      `¿Ejecutar CARGA MASIVA (seed) de ${seedCuponsData.length} cupón(es) desde cupons.json hacia Firestore?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const count = await seedAllCupons(seedCuponsData);
      setModalConfig({
        show: true,
        title: '¡ Carga Seed Completada !',
        message: `Se cargaron ${count} cupón(es) en la colección cupons de Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Carga Seed !',
        message: err.message || 'No se pudo completar la carga seed.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleClearCupons = async () => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Vaciar por completo la colección "cupons" en Firestore (${allCupons.length} documento(s))?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const count = await clearCupons();
      setModalConfig({
        show: true,
        title: '¡ Colección Limpiada !',
        message: `Se eliminaron ${count} documento(s) de la colección cupons en Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Limpieza !',
        message: err.message || 'No se pudo limpiar la colección cupons.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleResetCupons = async () => {
    const confirmed = window.confirm(
      `¿Limpiar la colección "cupons" y volver a cargar los ${seedCuponsData.length} cupón(es) base desde cupons.json?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      await resetCupons(seedCuponsData);
      setModalConfig({
        show: true,
        title: '¡ Reset de Cupones Completado !',
        message: 'La colección cupons fue reiniciada con los datos de cupons.json.',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reset !',
        message: err.message || 'No se pudo reiniciar la colección cupons.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
  };

  return {
    filteredCupons,
    totalCount: allCupons.length,
    activeCount: cupons.length,
    deletedCount: deletedCupons.length,
    loadingCupons,
    errorCupons,
    bulkBusy,
    uploadingImage,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCupons: loadCupons,
    showForm,
    editingCupon,
    formData,
    imageFile,
    formError,
    openCreateForm,
    openEditForm,
    closeForm,
    handleFormChange,
    handleImageFileChange,
    handleSaveCupon,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCupons,
    handleClearCupons,
    handleResetCupons,
    modalConfig,
    closeModal,
  };
}