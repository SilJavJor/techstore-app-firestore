/* ==========================================================================
  Hook: useBrandsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de marcas. El alta y la
    edición se delegan a AddBrandPage y EditBrandPage.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contexto
import { useBrands } from '../../../context/Brands/BrandsContext';

// JSON
const BRANDS_SEED_ENDPOINT = '/data/brands/brands.json';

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

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

  const filteredBrands = useMemo(() => {
    return allBrands.filter((b) => {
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
    const res = await fetch(BRANDS_SEED_ENDPOINT);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${BRANDS_SEED_ENDPOINT} (HTTP ${res.status}).`);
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
      message: `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) a la marca "${targetBrand.name}"?`,
      confirmText: 'Sí, dar de baja',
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
      message: `¿Restaurar la marca "${targetBrand.name}" (active = true, deleted = 0)?`,
      confirmText: 'Sí, restaurar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetBrand) => {
    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetBrand,
      seedList: null,
      title: '¡ Advertencia: Eliminación Definitiva !',
      message: `ADVERTENCIA: ¿Eliminar FÍSICAMENTE la marca "${targetBrand.name}"?\n\nEsta acción es irreversible.`,
      confirmText: 'Eliminar Definitivo',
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
        message: `¿Ejecutar CARGA MASIVA de ${seedList.length} marca(s) desde brands.json hacia la base?`,
        confirmText: 'Cargar Todo',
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
      title: '¡ Advertencia: Limpiar Colección !',
      message: `ADVERTENCIA: ¿Vaciar por completo la colección "Marcas" (${allBrands.length} documento(s))?`,
      confirmText: 'Limpiar Todo',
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
        title: '¡ Confirmar Reset de Marcas !',
        message: `¿Limpiar la colección "brands" y volver a cargar las ${seedList.length} marca(s) base desde brands.json?`,
        confirmText: 'Limpiar y Cargar',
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
          message: `Se cargaron ${count} Marca(s) en la colección Marcas.`,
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

        const count = await clearBrands();

        setModalConfig({
          show: true,
          title: '¡ Colección Limpiada !',
          message: `Se eliminaron ${count} documento(s) de la colección brands.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Limpieza !',
          message: err.message || 'No se pudo limpiar la colección brands.',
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
          message: 'La colección Marcas fue reestablecida con los datos de brands.json.',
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

  const closeModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
  };

  return {
    filteredBrands,
    totalCount: allBrands.length,
    activeCount: brands.length,
    deletedCount: deletedBrands.length,
    loadingBrands,
    errorBrands,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadBrands: loadBrands,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedBrands,
    handleClearBrands,
    handleResetBrands,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}