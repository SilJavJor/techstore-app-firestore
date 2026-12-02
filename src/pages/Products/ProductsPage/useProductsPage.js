/* ==========================================================================
  Hook: useProductsPage.js
  Descripción: Gestiona listado, filtros, búsqueda, borrado lógico,
    restauración, borrado físico, carga seed y limpieza masiva de productos.
    El alta y la edición se delegan a AddProductPage y EditProductPage.
  Autor: Silvio Jorda
  Fecha: 2026-12-02
========================================================================== */

// Importaciones
import { useState, useMemo, useCallback } from 'react';

// Contextos
import { useProducts } from '../../../context/Products/ProductsContext';
import { useBrands } from '../../../context/Brands/BrandsContext';
import { useCategories } from '../../../context/Categories/CategoriesContext';

// JSON
const PRODUCTS_SEED_ENDPOINT = '/data/products/products.json';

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

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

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
      return product.brandSlug || '';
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
      return product.categorySlug || '';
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
    const res = await fetch(PRODUCTS_SEED_ENDPOINT);
    if (!res.ok) {
      throw new Error(`No se pudo obtener ${PRODUCTS_SEED_ENDPOINT} (HTTP ${res.status}).`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  const handleSoftDelete = async (targetProduct) => {
    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) al producto "${targetProduct.name}"?`
    );
    if (!confirmed) return;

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
  };

  const handleRestore = async (targetProduct) => {
    const confirmed = window.confirm(
      `¿Restaurar el producto "${targetProduct.name}" (active = true, deleted = 0)?`
    );
    if (!confirmed) return;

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
  };

  const handleHardDelete = async (targetProduct) => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Eliminar FÍSICAMENTE de Firestore el producto "${targetProduct.name}"?\n\nEsta acción es irreversible.`
    );
    if (!confirmed) return;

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
  };

  const handleSeedProducts = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();
      const confirmed = window.confirm(
        `¿Ejecutar CARGA MASIVA (seed) de ${seedList.length} producto(s) desde products.json hacia Firestore?`
      );
      if (!confirmed) return;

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
  };

  const handleClearProducts = async () => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Vaciar por completo la colección "products" en Firestore (${(allProducts || []).length} documento(s))?`
    );
    if (!confirmed) return;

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
  };

  const handleResetProducts = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();
      const confirmed = window.confirm(
        `¿Limpiar la colección "products" y volver a cargar los ${seedList.length} producto(s) base desde products.json?`
      );
      if (!confirmed) return;

      await resetProducts(seedList);
      setModalConfig({
        show: true,
        title: '¡ Reset de Productos Completado !',
        message: 'La colección products fue reiniciada con los datos de products.json.',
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

  const closeModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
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
    reloadProducts: loadProducts,
    getBrandLabel,
    getCategoryLabel,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedProducts,
    handleClearProducts,
    handleResetProducts,
    modalConfig,
    closeModal,
  };
}