/* ==========================================================================
  Hook: useCuponsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de cupones. El alta y la
    edición se delegan a AddCuponPage y EditCuponPage.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contexto
import { useCupons } from '../../../context/Cupons/CuponsContext';

// Endpoint del archivo
const CUPONS_SEED_ENDPOINT = '/data/cupons/cupons.json';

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
    try {
      setBulkBusy(true);

      const seedList = await fetchSeedData();

      const confirmed = window.confirm(
        `¿Ejecutar CARGA MASIVA (seed) de ${seedList.length} cupón(es) desde cupons.json hacia Firestore?`
      );
      if (!confirmed) return;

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
    try {
      setBulkBusy(true);

      const seedList = await fetchSeedData();

      const confirmed = window.confirm(
        `¿Limpiar la colección "cupons" y volver a cargar los ${seedList.length} cupón(es) base desde cupons.json?`
      );

      if (!confirmed) return;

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
  };
}