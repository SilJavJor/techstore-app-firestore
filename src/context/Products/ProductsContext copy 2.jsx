/* eslint-disable react-hooks/set-state-in-effect */
/* ==========================================================================
  Componente ProductContext.jsx
  Descripción: Sub-contexto independiente para el catálogo de productos
    con operaciones CRUD completas y persistencia local.
  Autor: Silvio Jorda
  Date: 2026-10-09
========================================================================== */

// Importaciones
/* ==========================================================================
  Componente ProductsContext.jsx
  Descripción: Contexto de productos con soporte para borrado lógico
    (softDeleteProduct), restauración (restoreProduct) y borrado físico
    (hardDeleteProduct).
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchProducts,
  createProduct,
  updateProduct as updateProductService,
  softDeleteProduct as softDeleteProductService,
  restoreProduct as restoreProductService,
  hardDeleteProduct as hardDeleteProductService,
  clearAllProducts,
  seedProducts
} from '../../services/ApiServiceProducts/apiServiceProducts';

const ProductsContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) {
    throw new Error('useProducts debe ser usado dentro de un ProductsProvider');
  }
  return context;
}

export function ProductsProvider({ children }) {
  const [allProducts, setAllProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [errorProducts, setErrorProducts] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setErrorProducts(null);
    try {
      const data = await fetchProducts();
      setAllProducts(data);
    } catch (error) {
      console.error('Error al cargar productos desde Firestore:', error);
      setErrorProducts(error.message);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Productos activos visibles en el catálogo público
  const products = useMemo(
    () => allProducts.filter((p) => Number(p.deleted) !== 1),
    [allProducts]
  );

  // Productos en papelera (borrado lógico) para administración
  const deletedProducts = useMemo(
    () => allProducts.filter((p) => Number(p.deleted) === 1),
    [allProducts]
  );

  const getNextProductId = () => {
    return String((allProducts?.length || 0) + 1);
  };

  const addProduct = async (newProductData) => {
    const created = await createProduct(newProductData);
    setAllProducts((prev) => [created, ...prev]);
    return created;
  };

  const updateProduct = async (id, updatedData) => {
    await updateProductService(id, updatedData);
    setAllProducts((prev) =>
      prev.map((product) =>
        String(product.id) === String(id) ? { ...product, ...updatedData } : product
      )
    );
    return { success: true };
  };

  // Borrado lógico (soft delete)
  const softDeleteProduct = async (id) => {
    const { deletedAt } = await softDeleteProductService(id);
    setAllProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, deleted: 1, deletedAt } : p))
    );
    return { success: true };
  };

  // Restaurar desde papelera
  const restoreProduct = async (id) => {
    await restoreProductService(id);
    setAllProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, deleted: 0, deletedAt: null } : p))
    );
    return { success: true };
  };

  // Borrado físico definitivo (hard delete)
  const hardDeleteProduct = async (id) => {
    await hardDeleteProductService(id);
    setAllProducts((prev) => prev.filter((p) => String(p.id) !== String(id)));
    return { success: true };
  };

  const clearProducts = async () => {
    await clearAllProducts();
    setAllProducts([]);
  };

  const resetProducts = async (newList) => {
    await clearAllProducts();
    await seedProducts(newList);
    await loadProducts();
  };

  return (
    <ProductsContext.Provider
      value={{
        products,
        allProducts,
        deletedProducts,
        loadingProducts,
        errorProducts,
        getNextProductId,
        addProduct,
        updateProduct,
        deleteProduct: softDeleteProduct, // Por defecto la baja estándar en UI es lógica
        softDeleteProduct,
        restoreProduct,
        hardDeleteProduct,
        clearProducts,
        resetProducts
      }}
    >
      {children}
    </ProductsContext.Provider>
  );
}