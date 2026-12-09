/* ==========================================================================
  Hook: useCategoriesPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de categorías en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useMemo, useCallback } from 'react';

// Contexto
import { useCategories } from '../../../context/Categories/CategoriesContext';

// JSON
const CATEGORIES_DATA = '/data/categories/categories.json';

const INITIAL_CONFIRM_MODAL = {
  show: false,
  action: null,
  targetCategory: null,
  seedList: null,
  title: '',
  message: '',
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
};

export const formatCategoryDeletedDate = (deletedAt) => {
  if (!deletedAt) return '';
  const parsedDate =
    typeof deletedAt?.toDate === 'function' ? deletedAt.toDate() : new Date(deletedAt);
  return Number.isNaN(parsedDate.getTime())
    ? ''
    : parsedDate.toLocaleDateString('es-AR');
};

export function useCategoriesPage() {
  const {
    categories,
    allCategories,
    deletedCategories,
    loadingCategories,
    errorCategories,
    loadCategories,
    softDeleteCategory,
    restoreCategory,
    hardDeleteCategory,
    clearCategories,
    seedAllCategories,
    resetCategories,
  } = useCategories();

  const [statusFilter, setStatusFilter] = useState('active'); // 'all' | 'active' | 'deleted'
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [dismissedError, setDismissedError] = useState(null);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

  const showLoadErrorModal = Boolean(errorCategories) && dismissedError !== errorCategories;

  const activeModal = modalConfig.show
    ? modalConfig
    : showLoadErrorModal
      ? {
          show: true,
          title: '¡ Error al Cargar Categorías !',
          message: `No se pudieron cargar las categorías desde Firestore: ${errorCategories}`,
        }
      : { show: false, title: '', message: '' };

  const closeModal = useCallback(() => {
    if (modalConfig.show) {
      setModalConfig({ show: false, title: '', message: '' });
    } else if (showLoadErrorModal) {
      setDismissedError(errorCategories);
    }
  }, [modalConfig.show, showLoadErrorModal, errorCategories]);

  const reloadCategories = useCallback(() => {
    setDismissedError(null);
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    return (allCategories || []).filter((cat) => {
      const isDeleted = Number(cat.deleted) === 1 || cat.active === false;

      if (statusFilter === 'active' && isDeleted) return false;
      if (statusFilter === 'deleted' && !isDeleted) return false;

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchesName = (cat.name || '').toLowerCase().includes(q);
        const matchesSlug = (cat.slug || '').toLowerCase().includes(q);
        const matchesDescription = (cat.description || '').toLowerCase().includes(q);

        if (!matchesName && !matchesSlug && !matchesDescription) return false;
      }

      return true;
    });
  }, [allCategories, statusFilter, searchTerm]);

  const fetchSeedData = async () => {
    const res = await fetch(CATEGORIES_DATA);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${CATEGORIES_DATA} (HTTP ${res.status}).`);
    }

    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  const handleSoftDelete = (targetCategory) => {
    setConfirmModal({
      show: true,
      action: 'softDelete',
      targetCategory,
      seedList: null,
      title: '¡ Confirmar Baja Lógica !',
      message: `¿Aplicar baja lógica (inactivo) a la categoría "${targetCategory.name}"?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleRestore = (targetCategory) => {
    setConfirmModal({
      show: true,
      action: 'restore',
      targetCategory,
      seedList: null,
      title: '¡ Confirmar Restauración !',
      message: `¿Restaurar la categoría "${targetCategory.name}" a estado activo?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetCategory) => {
    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetCategory,
      seedList: null,
      title: '¡ Advertencia: Eliminación Definitiva !',
      message: `¿Eliminar físicamente de Firestore la categoría "${targetCategory.name}"? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSeedCategories = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'seed',
        targetCategory: null,
        seedList,
        title: '¡ Confirmar Carga Masiva !',
        message: `¿Ejecutar carga masiva de ${seedList.length} categoría(s) desde categories.json hacia Firestore?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en la Carga !',
        message: err.message || 'No se pudo completar la carga.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleClearCategories = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetCategory: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `¿Vaciar por completo la colección "categories" en Firestore (${(allCategories || []).length} documento(s))? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleResetCategories = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'reset',
        targetCategory: null,
        seedList,
        title: '¡ Confirmar Reset de Categorías !',
        message: `¿Limpiar la colección "categories" y volver a cargar las ${seedList.length} categoría(s) base desde categories.json?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reset !',
        message: err.message || 'No se pudo reiniciar la colección categories.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeConfirmModal = () => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  };

  const handleConfirmAction = async () => {
    const { action, targetCategory, seedList } = confirmModal;

    closeConfirmModal();

    if (!action) return;

    if (action === 'softDelete' && targetCategory) {
      try {
        setProcessingId(targetCategory.id);
        await softDeleteCategory(targetCategory.id);
        setModalConfig({
          show: true,
          title: '¡ Baja Lógica Aplicada !',
          message: `La categoría "${targetCategory.name}" fue movida a inactivas.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo dar de baja la categoría.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'restore' && targetCategory) {
      try {
        setProcessingId(targetCategory.id);
        await restoreCategory(targetCategory.id);
        setModalConfig({
          show: true,
          title: '¡ Categoría Restaurada !',
          message: `La categoría "${targetCategory.name}" volvió a estado activo.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo restaurar la categoría.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'hardDelete' && targetCategory) {
      try {
        setProcessingId(targetCategory.id);
        await hardDeleteCategory(targetCategory.id);
        setModalConfig({
          show: true,
          title: '¡ Categoría Eliminada !',
          message: `La categoría "${targetCategory.name}" fue eliminada definitivamente de Firestore.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo eliminar la categoría.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'seed' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        const count = await seedAllCategories(seedList);
        setModalConfig({
          show: true,
          title: '¡ Carga Seed Completada !',
          message: `Se cargaron ${count} categoría(s) en la colección categories de Firestore.`,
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
      return;
    }

    if (action === 'clear') {
      try {
        setBulkBusy(true);
        const count = await clearCategories();
        setModalConfig({
          show: true,
          title: '¡ Colección Limpiada !',
          message: `Se eliminaron ${count} documento(s) de la colección categories.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Limpieza !',
          message: err.message || 'No se pudo limpiar la colección categories.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'reset' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        await resetCategories(seedList);
        setModalConfig({
          show: true,
          title: '¡ Reset de Categorías Completado !',
          message: 'La colección categories fue reiniciada con los datos de categories.json.',
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Reset !',
          message: err.message || 'No se pudo reiniciar la colección categories.',
        });
      } finally {
        setBulkBusy(false);
      }
    }
  };

  return {
    filteredCategories,
    totalCount: (allCategories || []).length,
    activeCount: (categories || []).length,
    deletedCount: (deletedCategories || []).length,
    loadingCategories,
    errorCategories,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCategories,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCategories,
    handleClearCategories,
    handleResetCategories,
    modalConfig: activeModal,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}