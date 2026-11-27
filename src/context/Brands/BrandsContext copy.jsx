/* eslint-disable react-hooks/set-state-in-effect */
/* ==========================================================================
  Componente BrandsContext.jsx
  Descripción: Sub-contexto independiente para la gestión de marcas
    con carga remota vía fetch ('/data/brands/brands.json'),
    operaciones CRUD completas y persistencia en localStorage.
  Autor: Silvio Jorda
  Fecha: 2026-11-03
========================================================================== */

// Importaciones
/* ==========================================================================
  Componente BrandsContext.jsx
  Descripción: Contexto de marcas con borrado lógico, restauración y
    borrado físico en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente BrandsContext.jsx
  Descripción: Contexto de marcas con borrado lógico, restauración y
    borrado físico en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchBrands,
  createBrand,
  updateBrand as updateBrandService,
  softDeleteBrand as softDeleteBrandService,
  restoreBrand as restoreBrandService,
  hardDeleteBrand as hardDeleteBrandService,
  clearAllBrands,
  seedBrands
} from '../../services/ApiServiceBrands/apiServiceBrands';

const BrandsContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useBrands() {
  const context = useContext(BrandsContext);
  if (!context) {
    throw new Error('useBrands debe ser usado dentro de un BrandsProvider');
  }
  return context;
}

export function BrandsProvider({ children }) {
  const [allBrands, setAllBrands] = useState([]);
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [errorBrands, setErrorBrands] = useState(null);

  const loadBrands = useCallback(async () => {
    setLoadingBrands(true);
    setErrorBrands(null);
    try {
      const data = await fetchBrands();
      setAllBrands(data);
    } catch (err) {
      console.error('Error cargando las marcas desde Firestore:', err);
      setErrorBrands(err.message);
    } finally {
      setLoadingBrands(false);
    }
  }, []);

  useEffect(() => {
    loadBrands();
  }, [loadBrands]);

  const brands = useMemo(
    () => allBrands.filter((b) => Number(b.deleted) !== 1),
    [allBrands]
  );

  const deletedBrands = useMemo(
    () => allBrands.filter((b) => Number(b.deleted) === 1),
    [allBrands]
  );

  const getNextBrandId = () => {
    return String((allBrands?.length || 0) + 1);
  };

  const addBrand = async (newBrandData) => {
    const created = await createBrand(newBrandData);
    setAllBrands((prev) => [...prev, created]);
    return created;
  };

  const updateBrand = async (id, updatedData) => {
    await updateBrandService(id, updatedData);
    setAllBrands((prev) =>
      prev.map((brand) => (String(brand.id) === String(id) ? { ...brand, ...updatedData } : brand))
    );
    return { success: true };
  };

  const softDeleteBrand = async (id) => {
    const { deletedAt } = await softDeleteBrandService(id);
    setAllBrands((prev) =>
      prev.map((b) => (String(b.id) === String(id) ? { ...b, deleted: 1, deletedAt } : b))
    );
    return { success: true };
  };

  const restoreBrand = async (id) => {
    await restoreBrandService(id);
    setAllBrands((prev) =>
      prev.map((b) => (String(b.id) === String(id) ? { ...b, deleted: 0, deletedAt: null } : b))
    );
    return { success: true };
  };

  const hardDeleteBrand = async (id) => {
    await hardDeleteBrandService(id);
    setAllBrands((prev) => prev.filter((brand) => String(brand.id) !== String(id)));
    return { success: true };
  };

  const clearBrands = async () => {
    await clearAllBrands();
    setAllBrands([]);
  };

  const resetBrands = async (newList) => {
    await clearAllBrands();
    await seedBrands(newList);
    await loadBrands();
  };

  return (
    <BrandsContext.Provider
      value={{
        brands,
        allBrands,
        deletedBrands,
        loadingBrands,
        errorBrands,
        getNextBrandId,
        addBrand,
        updateBrand,
        deleteBrand: softDeleteBrand,
        softDeleteBrand,
        restoreBrand,
        hardDeleteBrand,
        clearBrands,
        resetBrands
      }}
    >
      {children}
    </BrandsContext.Provider>
  );
}