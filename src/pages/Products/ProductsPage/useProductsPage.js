/* ==========================================================================
  Hook: useProductsPage.js
  Descripción: Gestiona listado, filtros, búsqueda, borrado lógico,
    restauración, borrado físico, carga seed y limpieza masiva de productos en
    Firestore con modales MsgBtnAccept y MsgBtnAcceptCancel.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useMemo, useCallback } from 'react';

// Contextos
import { useProducts } from '../../../context/Products/ProductsContext';
import { useBrands } from '../../../context/Brands/BrandsContext';
import { useCategories } from '../../../context/Categories/CategoriesContext';

// JSON
const PRODUCTS_DATA = '/data/products/products.json';

const INITIAL_CONFIRM_MODAL = {
  show: false,
  action: null,
  targetProduct: null,
  seedList: null,
  title: '',
  message: '',
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
};

export const formatProductDeletedDate = (deletedAt) => {
  if (!deletedAt) return '';
  const parsedDate =
    typeof deletedAt?.toDate === 'function' ? deletedAt.toDate() : new Date(deletedAt);
  return Number.isNaN(parsedDate.getTime())
    ? ''
    : parsedDate.toLocaleDateString('es-AR');
};

export function useProductsPage() {
  const {
    products,
    allProducts,
    deletedProducts,
    loadingProducts,
    errorProducts,
    loadProducts,
    softDeleteProduct,
    restoreProduct,
    hardDeleteProduct,
    clearProducts,
    seedAllProducts,
    resetProducts,
  } = useProducts();

  const { allBrands } = useBrands();
  const { allCategories } = useCategories();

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

  const showLoadErrorModal = Boolean(errorProducts) && dismissedError !== errorProducts;

  const activeModal = modalConfig.show
    ? modalConfig
    : showLoadErrorModal
      ? {
          show: true,
          title: '¡ Error al Cargar Productos !',
          message: `No se pudieron cargar los productos desde Firestore: ${errorProducts}`,
        }
      : { show: false, title: '', message: '' };

  const closeModal = useCallback(() => {
    if (modalConfig.show) {
      setModalConfig({ show: false, title: '', message: '' });
    } else if (showLoadErrorModal) {
      setDismissedError(errorProducts);
    }
  }, [modalConfig.show, showLoadErrorModal, errorProducts]);

  const reloadProducts = useCallback(() => {
    setDismissedError(null);
    loadProducts();
  }, [loadProducts]);

  const brandMap = useMemo(() => {
    const map = new Map();
    (allBrands || []).forEach((b) => {
      map.set(String(b.id), b.name);
      if (b.slug) map.set(String(b.slug).toLowerCase(), b.name);
    });
    return map;
  }, [allBrands]);

  const categoryMap = useMemo(() => {
    const map = new Map();
    (allCategories || []).forEach((c) => {
      map.set(String(c.id), c.name);
      if (c.slug) map.set(String(c.slug).toLowerCase(), c.name);
    });
    return map;
  }, [allCategories]);

  const getBrandLabel = useCallback(
    (product) => {
      if (product.brandId && brandMap.has(String(product.brandId))) {
        return brandMap.get(String(product.brandId));
      }
      if (product.brandSlug && brandMap.has(String(product.brandSlug).toLowerCase())) {
        return brandMap.get(String(product.brandSlug).toLowerCase());
      }
      return product.brandSlug || product.brand || '';
    },
    [brandMap]
  );

  const getCategoryLabel = useCallback(
    (product) => {
      if (product.categoryId && categoryMap.has(String(product.categoryId))) {
        return categoryMap.get(String(product.categoryId));
      }
      if (product.categorySlug && categoryMap.has(String(product.categorySlug).toLowerCase())) {
        return categoryMap.get(String(product.categorySlug).toLowerCase());
      }
      return product.categorySlug || product.category || '';
    },
    [categoryMap]
  );

  const filteredProducts = useMemo(() => {
    return (allProducts || []).filter((p) => {
      const isDeleted = Number(p.deleted) === 1 || p.active === false;

      if (statusFilter === 'active' && isDeleted) return false;
      if (statusFilter === 'deleted' && !isDeleted) return false;

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const brandLabel = getBrandLabel(p).toLowerCase();
        const categoryLabel = getCategoryLabel(p).toLowerCase();
        const matchesName = (p.name || '').toLowerCase().includes(q);
        const matchesDescription = (p.description || '').toLowerCase().includes(q);
        const matchesBrand = brandLabel.includes(q);
        const matchesCategory = categoryLabel.includes(q);

        if (!matchesName && !matchesDescription && !matchesBrand && !matchesCategory) {
          return false;
        }
      }

      return true;
    });
  }, [allProducts, statusFilter, searchTerm, getBrandLabel, getCategoryLabel]);

  const fetchSeedData = async () => {
    const res = await fetch(PRODUCTS_DATA);
    if (!res.ok) {
      throw new Error(`No se pudo obtener ${PRODUCTS_DATA} (HTTP ${res.status}).`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  const handleSoftDelete = (targetProduct) => {
    setConfirmModal({
      show: true,
      action: 'softDelete',
      targetProduct,
      seedList: null,
      title: '¡ Confirmar Baja Lógica !',
      message: `¿Aplicar baja lógica (inactivo) al producto "${targetProduct.name}"?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleRestore = (targetProduct) => {
    setConfirmModal({
      show: true,
      action: 'restore',
      targetProduct,
      seedList: null,
      title: '¡ Confirmar Restauración !',
      message: `¿Restaurar el producto "${targetProduct.name}" a estado activo?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetProduct) => {
    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetProduct,
      seedList: null,
      title: '¡ Advertencia: Eliminación Definitiva !',
      message: `¿Eliminar físicamente de Firestore el producto "${targetProduct.name}"? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSeedProducts = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'seed',
        targetProduct: null,
        seedList,
        title: '¡ Confirmar Carga Masiva !',
        message: `¿Ejecutar carga masiva de ${seedList.length} producto(s) desde products.json hacia Firestore?`,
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

  const handleClearProducts = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetProduct: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `¿Vaciar por completo la colección "products" en Firestore (${(allProducts || []).length} documento(s))? Esta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleResetProducts = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'reset',
        targetProduct: null,
        seedList,
        title: '¡ Confirmar Reinicio de Productos !',
        message: `¿Eliminar la colección "Productos" y volver a cargar los ${seedList.length} producto(s) base desde products.json?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reset !',
        message: err.message || 'No se pudo reiniciar la colección products.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeConfirmModal = () => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  };

  const handleConfirmAction = async () => {
    const { action, targetProduct, seedList } = confirmModal;

    closeConfirmModal();

    if (!action) return;

    if (action === 'softDelete' && targetProduct) {
      try {
        setProcessingId(targetProduct.id);
        await softDeleteProduct(targetProduct.id);
        setModalConfig({
          show: true,
          title: '¡ Baja Lógica Aplicada !',
          message: `El producto "${targetProduct.name}" fue movido a inactivos.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo dar de baja el producto.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'restore' && targetProduct) {
      try {
        setProcessingId(targetProduct.id);
        await restoreProduct(targetProduct.id);
        setModalConfig({
          show: true,
          title: '¡ Producto Restaurado !',
          message: `El producto "${targetProduct.name}" volvió a estado activo.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo restaurar el producto.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'hardDelete' && targetProduct) {
      try {
        setProcessingId(targetProduct.id);
        await hardDeleteProduct(targetProduct.id);
        setModalConfig({
          show: true,
          title: '¡ Producto Eliminado !',
          message: `El producto "${targetProduct.name}" fue eliminado definitivamente de Firestore.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo eliminar el producto.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'seed' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        const count = await seedAllProducts(seedList);
        setModalConfig({
          show: true,
          title: '¡ Carga Seed Completada !',
          message: `Se cargaron ${count} producto(s) en la colección products de Firestore.`,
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
        const count = await clearProducts();
        setModalConfig({
          show: true,
          title: '¡ Colección Limpiada !',
          message: `Se eliminaron ${count} documento(s) de la colección products en Firestore.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Limpieza !',
          message: err.message || 'No se pudo limpiar la colección products.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'reset' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        await resetProducts(seedList);
        setModalConfig({
          show: true,
          title: '¡ Reinicio de Productos Completado !',
          message: 'La colección Productos fue reiniciada con los datos de products.json.',
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Reset !',
          message: err.message || 'No se pudo reiniciar la colección products.',
        });
      } finally {
        setBulkBusy(false);
      }
    }
  };

  return {
    filteredProducts,
    totalCount: (allProducts || []).length,
    activeCount: (products || []).length,
    deletedCount: (deletedProducts || []).length,
    loadingProducts,
    errorProducts,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadProducts,
    getBrandLabel,
    getCategoryLabel,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedProducts,
    handleClearProducts,
    handleResetProducts,
    modalConfig: activeModal,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}