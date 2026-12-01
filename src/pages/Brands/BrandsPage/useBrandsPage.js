/* ==========================================================================
  Hook: useBrandsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de marcas. El alta y la
    edición se delegan a AddBrandPage y EditBrandPage.
  Autor: Silvio Jorda
  Fecha: 2026-11-30
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contexto
import { useBrands } from '../../../context/Brands/BrandsContext';

// JSON
const BRANDS_SEED_ENDPOINT = '/data/brands/brands.json';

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

  const handleSoftDelete = async (targetBrand) => {
    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) a la marca "${targetBrand.name}"?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(targetBrand.id);

      await softDeleteBrand(targetBrand.id);

      setModalConfig({
        show: true,
        title: '¡ Baja Lógica Aplicada !',
        message: `La marca "${targetBrand.name}" fue movida a inactivos.`,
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
  };

  const handleRestore = async (targetBrand) => {
    const confirmed = window.confirm(
      `¿Restaurar la marca "${targetBrand.name}" (active = true, deleted = 0)?`
    );

    if (!confirmed) return;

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
  };

  const handleHardDelete = async (targetBrand) => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Eliminar FÍSICAMENTE la marca "${targetBrand.name}"?\n\nEsta acción es irreversible.`
    );
    if (!confirmed) return;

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
  };

  const handleSeedBrands = async () => {
    try {
      setBulkBusy(true);

      const seedList = await fetchSeedData();

      const confirmed = window.confirm(
        `¿ Ejecutar CARGA MASIVA de ${seedList.length} marca(s) desde brands.json hacia la base ?`
      );
      if (!confirmed) return;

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
  };

  const handleClearBrands = async () => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿ Vaciar por completo la colección "Marcas" (${allBrands.length} documento(s))?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const count = await clearBrands();
      setModalConfig({
        show: true,
        title: '¡ Colección Limpiada !',
        message: `Se eliminaron ${count} documento(s) de la colección brands en Firestore.`,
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
  };

  const handleResetBrands = async () => {
    try {
      setBulkBusy(true);

      const seedList = await fetchSeedData();

      const confirmed = window.confirm(
        `¿Limpiar la colección "brands" y volver a cargar las ${seedList.length} marca(s) base desde brands.json?`
      );
      if (!confirmed) return;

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
  };
}