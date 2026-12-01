/* ==========================================================================
  Hook: useCategoriesPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de categorías. El alta y la
    edición se delegan a AddCategoryPage y EditCategoryPage.
  Autor: Silvio Jorda
  Fecha: 2026-11-30
========================================================================== */

import { useState, useMemo } from 'react';
import { useCategories } from '../../../context/Categories/CategoriesContext';

const CATEGORIES_SEED_ENDPOINT = '/data/categories/categories.json';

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

  const handleSoftDelete = async (targetCategory) => {
    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) a la categoría "${targetCategory.name}"?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetCategory.id);
      await softDeleteCategory(targetCategory.id);
      setModalConfig({
        show: true,
        title: '¡ Baja Lógica Aplicada !',
        message: `La categoría "${targetCategory.name}" fue movida a inactivos.`,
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
  };

  const handleRestore = async (targetCategory) => {
    const confirmed = window.confirm(
      `¿Restaurar la categoría "${targetCategory.name}" (active = true, deleted = 0)?`
    );
    if (!confirmed) return;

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
  };

  const handleHardDelete = async (targetCategory) => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Eliminar FÍSICAMENTE de Firestore la categoría "${targetCategory.name}"?\n\nEsta acción es irreversible.`
    );
    if (!confirmed) return;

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
  };

  const handleSeedCategories = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();
      const confirmed = window.confirm(
        `¿Ejecutar CARGA MASIVA (seed) de ${seedList.length} categoría(s) desde categories.json hacia Firestore?`
      );
      if (!confirmed) return;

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
  };

  const handleClearCategories = async () => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Vaciar por completo la colección "categories" en Firestore (${(allCategories || []).length} documento(s))?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const count = await clearCategories();
      setModalConfig({
        show: true,
        title: '¡ Colección Limpiada !',
        message: `Se eliminaron ${count} documento(s) de la colección categories en Firestore.`,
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
  };

  const handleResetCategories = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();
      const confirmed = window.confirm(
        `¿Limpiar la colección "categories" y volver a cargar las ${seedList.length} categoría(s) base desde categories.json?`
      );
      if (!confirmed) return;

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
  };
}