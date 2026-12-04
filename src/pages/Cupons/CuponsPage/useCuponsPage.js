/* ==========================================================================
  Hook: useCuponsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de cupones. El alta y la
    edición se delegan a AddCuponPage y EditCuponPage.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contexto
import { useCupons } from '../../../context/Cupons/CuponsContext';

// Endpoint del archivo
const CUPONS_SEED_ENDPOINT = '/data/cupons/cupons.json';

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

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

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

  const fetchSeedData = async () => {
    const res = await fetch(CUPONS_SEED_ENDPOINT);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${CUPONS_SEED_ENDPOINT} (HTTP ${res.status}).`);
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
      message: `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) al cupón "${targetCupon.identifier}"?`,
      confirmText: 'Sí, dar de baja',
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
      message: `¿Restaurar el cupón "${targetCupon.identifier}" ?`,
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
      message: `ADVERTENCIA: ¿ Eliminae FÍSICAMENTE el cupón "${targetCupon.identifier}" ?\n\nEsta acción es irreversible.`,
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
        message: `¿ Ejecutar CARGA MASIVA (seed) de ${seedList.length} cupón(es) desde cupons.json ?`,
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
      message: `ADVERTENCIA: ¿ Vaciar por completo la colección "Cupones" (${allCupons.length} documento(s)) ?`,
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
        message: `¿ Elmina la colección "Cupones" y volver a cargar los ${seedList.length} cupón(es) base desde cupons.json ?`,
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
          message: `Se eliminaron ${count} documento(s) de la colección Cuupones.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en la Eliminación !',
          message: err.message || 'No se pudo elimnar la colección Cupones.',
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
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCupons: loadCupons,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCupons,
    handleClearCupons,
    handleResetCupons,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}