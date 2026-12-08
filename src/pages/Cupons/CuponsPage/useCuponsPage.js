/* ==========================================================================
  Hook: useCuponsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de cupones en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useMemo, useCallback } from 'react';

// Contexto
import { useCupons } from '../../../context/Cupons/CuponsContext';

// Archivo
const CUPONS_DATA = '/data/cupons/cupons.json';

const INITIAL_CONFIRM_MODAL = {
  show: false,
  action: null,
  targetCupon: null,
  seedList: null,
  title: '',
  message: '',
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
};

export const formatCuponDeletedDate = (deletedAt) => {
  if (!deletedAt) return '';
  const parsedDate =
    typeof deletedAt?.toDate === 'function' ? deletedAt.toDate() : new Date(deletedAt);
  return Number.isNaN(parsedDate.getTime())
    ? ''
    : parsedDate.toLocaleDateString('es-AR');
};

export function useCuponsPage() {
  const {
    cupons,
    allCupons,
    deletedCupons,
    loadingCupons,
    errorCupons,
    loadCupons,
    softDeleteCupon,
    restoreCupon,
    hardDeleteCupon,
    clearCupons,
    seedAllCupons,
    resetCupons,
  } = useCupons();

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

  const showLoadErrorModal = Boolean(errorCupons) && dismissedError !== errorCupons;

  const activeModal = modalConfig.show
    ? modalConfig
    : showLoadErrorModal
      ? {
          show: true,
          title: '¡ Error al Cargar Cupones !',
          message: `No se pudieron cargar los cupones desde Firestore: ${errorCupons}`,
        }
      : { show: false, title: '', message: '' };

  const closeModal = useCallback(() => {
    if (modalConfig.show) {
      setModalConfig({ show: false, title: '', message: '' });
    } else if (showLoadErrorModal) {
      setDismissedError(errorCupons);
    }
  }, [modalConfig.show, showLoadErrorModal, errorCupons]);

  const reloadCupons = useCallback(() => {
    setDismissedError(null);
    loadCupons();
  }, [loadCupons]);

  const filteredCupons = useMemo(() => {
    return (allCupons || []).filter((c) => {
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

  const fetchSeedData = async () => {
    const res = await fetch(CUPONS_DATA);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${CUPONS_DATA} (HTTP ${res.status}).`);
    }

    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  const handleSoftDelete = (targetCupon) => {
    setConfirmModal({
      show: true,
      action: 'softDelete',
      targetCupon,
      seedList: null,
      title: '¡ Confirmar Baja Lógica !',
      message: `¿Aplicar baja lógica (inactivo) al cupón "${targetCupon.identifier}"?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleRestore = (targetCupon) => {
    setConfirmModal({
      show: true,
      action: 'restore',
      targetCupon,
      seedList: null,
      title: '¡ Confirmar Restauración !',
      message: `¿Restaurar el cupón "${targetCupon.identifier}" a estado activo?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetCupon) => {
    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetCupon,
      seedList: null,
      title: '¡ Advertencia: Eliminación Definitiva !',
      message: `¿Eliminar físicamente de Firestore el cupón "${targetCupon.identifier}"? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSeedCupons = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'seed',
        targetCupon: null,
        seedList,
        title: '¡ Confirmar Carga Masiva !',
        message: `¿Ejecutar carga masiva de ${seedList.length} cupón(es) desde cupons.json hacia Firestore?`,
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

  const handleClearCupons = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetCupon: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `¿Vaciar por completo la colección "Cupones" en Firestore (${(allCupons || []).length} documento(s))? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleResetCupons = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'reset',
        targetCupon: null,
        seedList,
        title: '¡ Confirmar Reset de Cupones !',
        message: `¿Eliminar la colección "Cupones" y volver a cargar los ${seedList.length} cupón(es) base desde cupons.json?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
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

  const closeConfirmModal = () => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  };

  const handleConfirmAction = async () => {
    const { action, targetCupon, seedList } = confirmModal;

    closeConfirmModal();

    if (!action) return;

    if (action === 'softDelete' && targetCupon) {
      try {
        setProcessingId(targetCupon.id);
        await softDeleteCupon(targetCupon.id);
        setModalConfig({
          show: true,
          title: '¡ Baja Lógica Aplicada !',
          message: `El cupón "${targetCupon.identifier}" fue movido a inactivos.`,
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
      return;
    }

    if (action === 'restore' && targetCupon) {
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
      return;
    }

    if (action === 'hardDelete' && targetCupon) {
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
      return;
    }

    if (action === 'seed' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        const count = await seedAllCupons(seedList);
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
      return;
    }

    if (action === 'clear') {
      try {
        setBulkBusy(true);
        const count = await clearCupons();
        setModalConfig({
          show: true,
          title: '¡ Colección Eliminada !',
          message: `Se eliminaron ${count} documento(s) de la colección Cupones.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en la Eliminación !',
          message: err.message || 'No se pudo eliminar la colección Cupones.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'reset' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        await resetCupons(seedList);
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
    }
  };

  return {
    filteredCupons,
    totalCount: (allCupons || []).length,
    activeCount: (cupons || []).length,
    deletedCount: (deletedCupons || []).length,
    loadingCupons,
    errorCupons,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCupons,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCupons,
    handleClearCupons,
    handleResetCupons,
    modalConfig: activeModal,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}