/* ==========================================================================
  Hook: useBrandsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de marcas en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useMemo, useCallback } from 'react';

// Contexto
import { useBrands } from '../../../context/Brands/BrandsContext';

// JSON
const BRANDS_DATA = '/data/brands/brands.json';

const INITIAL_CONFIRM_MODAL = {
  show: false,
  action: null,
  targetBrand: null,
  seedList: null,
  title: '',
  message: '',
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
};

export const formatBrandDeletedDate = (deletedAt) => {
  if (!deletedAt) return '';
  const parsedDate =
    typeof deletedAt?.toDate === 'function' ? deletedAt.toDate() : new Date(deletedAt);
  return Number.isNaN(parsedDate.getTime())
    ? ''
    : parsedDate.toLocaleDateString('es-AR');
};

export function useBrandsPage() {
  const {
    brands,
    allBrands,
    deletedBrands,
    loadingBrands,
    errorBrands,
    loadBrands,
    softDeleteBrand,
    restoreBrand,
    hardDeleteBrand,
    clearBrands,
    seedAllBrands,
    resetBrands,
  } = useBrands();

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

  const showLoadErrorModal = Boolean(errorBrands) && dismissedError !== errorBrands;

  const activeModal = modalConfig.show
    ? modalConfig
    : showLoadErrorModal
      ? {
          show: true,
          title: '¡ Error al Cargar Marcas !',
          message: `No se pudieron cargar las marcas desde Firestore: ${errorBrands}`,
        }
      : { show: false, title: '', message: '' };

  const closeModal = useCallback(() => {
    if (modalConfig.show) {
      setModalConfig({ show: false, title: '', message: '' });
    } else if (showLoadErrorModal) {
      setDismissedError(errorBrands);
    }
  }, [modalConfig.show, showLoadErrorModal, errorBrands]);

  const reloadBrands = useCallback(() => {
    setDismissedError(null);
    loadBrands();
  }, [loadBrands]);

  const filteredBrands = useMemo(() => {
    return (allBrands || []).filter((b) => {
      const isDeleted = Number(b.deleted) === 1 || b.active === false;

      if (statusFilter === 'active' && isDeleted) return false;
      if (statusFilter === 'deleted' && !isDeleted) return false;

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchesName = (b.name || '').toLowerCase().includes(q);
        const matchesSlug = (b.slug || '').toLowerCase().includes(q);
        const matchesDescription = (b.description || '').toLowerCase().includes(q);

        if (!matchesName && !matchesSlug && !matchesDescription) return false;
      }

      return true;
    });
  }, [allBrands, statusFilter, searchTerm]);

  const fetchSeedData = async () => {
    const res = await fetch(BRANDS_DATA);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${BRANDS_DATA} (HTTP ${res.status}).`);
    }

    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  const handleSoftDelete = (targetBrand) => {
    setConfirmModal({
      show: true,
      action: 'softDelete',
      targetBrand,
      seedList: null,
      title: '¡ Confirmar Baja Lógica !',
      message: `¿Aplicar baja lógica (inactivo) a la marca "${targetBrand.name}"?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleRestore = (targetBrand) => {
    setConfirmModal({
      show: true,
      action: 'restore',
      targetBrand,
      seedList: null,
      title: '¡ Confirmar Restauración !',
      message: `¿Restaurar la marca "${targetBrand.name}" a estado activo?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetBrand) => {
    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetBrand,
      seedList: null,
      title: '¡ Advertencia: Borrado Físico !',
      message: `¿Eliminar físicamente de Firestore la marca "${targetBrand.name}"? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSeedBrands = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'seed',
        targetBrand: null,
        seedList,
        title: '¡ Confirmar Carga Masiva !',
        message: `¿Ejecutar carga masiva de ${seedList.length} marca(s) desde brands.json hacia Firestore?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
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

  const handleClearBrands = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetBrand: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `¿Vaciar por completo la colección "Marcas" en Firestore (${(allBrands || []).length} documento(s))? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleResetBrands = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'reset',
        targetBrand: null,
        seedList,
        title: '¡ Confirmar Reinicio de Marcas !',
        message: `¿Eliminar la colección "Marcas" y volver a cargar las ${seedList.length} marca(s) base desde brands.json?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reset !',
        message: err.message || 'No se pudo reiniciar la colección brands.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeConfirmModal = () => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  };

  const handleConfirmAction = async () => {
    const { action, targetBrand, seedList } = confirmModal;

    closeConfirmModal();

    if (!action) return;

    if (action === 'softDelete' && targetBrand) {
      try {
        setProcessingId(targetBrand.id);
        await softDeleteBrand(targetBrand.id);
        setModalConfig({
          show: true,
          title: '¡ Baja Lógica Aplicada !',
          message: `La marca "${targetBrand.name}" fue movida a inactivas.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo dar de baja la marca.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'restore' && targetBrand) {
      try {
        setProcessingId(targetBrand.id);
        await restoreBrand(targetBrand.id);
        setModalConfig({
          show: true,
          title: '¡ Marca Restaurada !',
          message: `La marca "${targetBrand.name}" volvió a estado activo.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo restaurar la marca.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'hardDelete' && targetBrand) {
      try {
        setProcessingId(targetBrand.id);
        await hardDeleteBrand(targetBrand.id);
        setModalConfig({
          show: true,
          title: '¡ Marca Eliminada !',
          message: `La marca "${targetBrand.name}" fue eliminada definitivamente de Firestore.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo eliminar la marca.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'seed' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        const count = await seedAllBrands(seedList);
        setModalConfig({
          show: true,
          title: '¡ Carga Seed Completada !',
          message: `Se cargaron ${count} marca(s) en la colección Marcas.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Carga Seed !',
          message: err.message || 'No se pudo completar la carga.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'clear') {
      try {
        setBulkBusy(true);
        const count = await clearBrands();
        setModalConfig({
          show: true,
          title: '¡ Colección Eliminada !',
          message: `Se eliminaron ${count} documento(s) de la colección Marcas.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en la Eliminación !',
          message: err.message || 'No se pudo eliminar la colección Marcas.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'reset' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        await resetBrands(seedList);
        setModalConfig({
          show: true,
          title: '¡ Reset de Marcas Completado !',
          message: 'La colección Marcas fue restablecida con los datos de brands.json.',
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Reset !',
          message: err.message || 'No se pudo reiniciar la colección brands.',
        });
      } finally {
        setBulkBusy(false);
      }
    }
  };

  return {
    filteredBrands,
    totalCount: (allBrands || []).length,
    activeCount: (brands || []).length,
    deletedCount: (deletedBrands || []).length,
    loadingBrands,
    errorBrands,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadBrands,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedBrands,
    handleClearBrands,
    handleResetBrands,
    modalConfig: activeModal,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}