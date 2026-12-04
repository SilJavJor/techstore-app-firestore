/* ==========================================================================
  Hook: useCategoriesPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de categorías. El alta y la
    edición se delegan a AddCategoryPage y EditCategoryPage.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contexto
import { useCategories } from '../../../context/Categories/CategoriesContext';

// JSON
const CATEGORIES_SEED_ENDPOINT = '/data/categories/categories.json';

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

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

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
    const res = await fetch(CATEGORIES_SEED_ENDPOINT);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${CATEGORIES_SEED_ENDPOINT} (HTTP ${res.status}).`);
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
      message: `¿ Aplicar BAJA LÓGICA a la categoría "${targetCategory.name}" ?`,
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
      message: `¿ Restaurar la categoría "${targetCategory.name}" ?`,
      confirmText: 'Axeptar',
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
      message: `ADVERTENCIA: ¿ Eliminar FÍSICAMENTE la categoría "${targetCategory.name}" ?\n\nEsta acción es irreversible.`,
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
        message: `¿ Ejecutar CARGA MASIVA de ${seedList.length} categoría(s) desde categories.json ?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en la carga !',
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
      title: '¡ Advertencia: Eliminación Colección !',
      message: `ADVERTENCIA: ¿ Vaciar por completo la colección "categories" (${(allCategories || []).length} documento(s)) ?`,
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

  const closeModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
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
    reloadCategories: loadCategories,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCategories,
    handleClearCategories,
    handleResetCategories,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}