/* ==========================================================================
  Componente ProductContext.jsx
  Descripción: Sub-contexto independiente para el catálogo de productos
    con operaciones CRUD completas y persistencia local.
  Autor: Silvio Jorda
  Date: 2026-10-09
========================================================================== */

/* ==========================================================================
  Componente ProductsContext.jsx
  Descripción: Contexto de productos con soporte para borrado lógico
    (softDeleteProduct), restauración (restoreProduct) y borrado físico
    (hardDeleteProduct).
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente ProductsContext.jsx
  Descripción: Contexto de administración de productos conectado a Firestore
    con CRUD, borrado lógico, restauración, borrado físico, limpieza y seed.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* eslint-disable react-hooks/set-state-in-effect */
// Importaciones
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { fetchProducts, createProduct, updateProduct as updateProductService,
  softDeleteProduct as softDeleteProductService, restoreProduct as restoreProductService,
  hardDeleteProduct as hardDeleteProductService, clearAllProducts, seedProducts,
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

  const products = useMemo(
    () => allProducts.filter((p) => Number(p.deleted) !== 1 && p.active !== false),
    [allProducts]
  );

  const deletedProducts = useMemo(
    () => allProducts.filter((p) => Number(p.deleted) === 1 || p.active === false),
    [allProducts]
  );

  const addProduct = async (newProductData) => {
    const created = await createProduct(newProductData);

    setAllProducts((prev) => [created, ...prev]);

    return created;
  };

  const updateProduct = async (id, updatedData) => {
    const updated = await updateProductService(id, updatedData);

    setAllProducts((prev) =>
      prev.map((product) =>
        String(product.id) === String(id) ? { ...product, ...updated } : product
      )
    );
    return { success: true, product: updated };
  };

  const softDeleteProduct = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await softDeleteProductService(id);

    setAllProducts((prev) =>
      prev.map((p) =>
        String(p.id) === String(id)
          ? { ...p, active, deleted, deletedAt, updatedAt }
          : p
      )
    );

    return { success: true };
  };

  const restoreProduct = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await restoreProductService(id);

    setAllProducts((prev) =>
      prev.map((p) =>
        String(p.id) === String(id)
          ? { ...p, active, deleted, deletedAt, updatedAt }
          : p
      )
    );

    return { success: true };
  };

  const hardDeleteProduct = async (id) => {
    await hardDeleteProductService(id);

    setAllProducts((prev) => prev.filter((p) => String(p.id) !== String(id)));

    return { success: true };
  };

  const clearProducts = async () => {
    const deletedCount = await clearAllProducts();

    setAllProducts([]);

    return deletedCount;
  };

  const seedAllProducts = async (list = []) => {
    const insertedCount = await seedProducts(list);

    await loadProducts();

    return insertedCount;
  };

  const resetProducts = async (newList = []) => {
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
        loadProducts,
        addProduct,
        updateProduct,
        deleteProduct: softDeleteProduct,
        softDeleteProduct,
        restoreProduct,
        hardDeleteProduct,
        clearProducts,
        seedAllProducts,
        resetProducts,
      }}
    >
      {children}
    </ProductsContext.Provider>
  );
}