/* ==========================================================================
  Componente CuponsContext.jsx
  Descripcion : Contexto de administración de cupones conectado a Firestore
    con CRUD, borrado lógico, restauración, borrado físico, limpieza y seed.
  Autor : Silvio Jorda
  Date : 2026-09-30
========================================================================== */

/* eslint-disable react-hooks/set-state-in-effect */
// Importaciones
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { fetchCupons, createCupon, updateCupon as updateCuponService, softDeleteCupon as softDeleteCuponService,
  restoreCupon as restoreCuponService, hardDeleteCupon as hardDeleteCuponService, clearAllCupons, seedCupons,
} from '../../services/ApiServiceCupons/apiServiceCupons';

const CuponsContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useCupons() {
  const context = useContext(CuponsContext);

  if (!context) {
    throw new Error('useCupons debe ser usado dentro de un CuponsProvider');
  }

  return context;
}

export function CuponsProvider({ children }) {
  const [allCupons, setAllCupons] = useState([]);

  const [loadingCupons, setLoadingCupons] = useState(true);

  const [errorCupons, setErrorCupons] = useState(null);

  const loadCupons = useCallback(async () => {
    setLoadingCupons(true);

    setErrorCupons(null);

    try {
      const data = await fetchCupons();

      setAllCupons(data);
    } catch (err) {
      console.error('Error cargando los cupones desde Firestore:', err);

      setErrorCupons(err.message);
    } finally {
      setLoadingCupons(false);
    }
  }, []);

  useEffect(() => {
    loadCupons();
  }, [loadCupons]);

  const cupons = useMemo(
    () => allCupons.filter((c) => Number(c.deleted) !== 1 && c.active !== false),
    [allCupons]
  );

  const deletedCupons = useMemo(
    () => allCupons.filter((c) => Number(c.deleted) === 1 || c.active === false),
    [allCupons]
  );

  const addCupon = async (newCuponData) => {
    const created = await createCupon(newCuponData);

    setAllCupons((prev) => [created, ...prev]);

    return created;
  };

  const updateCupon = async (id, updatedData) => {
    const updated = await updateCuponService(id, updatedData);

    setAllCupons((prev) =>
      prev.map((c) => (String(c.id) === String(id) ? { ...c, ...updated } : c))
    );

    return { success: true, cupon: updated };
  };

  const softDeleteCupon = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await softDeleteCuponService(id);

    setAllCupons((prev) =>
      prev.map((c) =>
        String(c.id) === String(id)
          ? { ...c, active, deleted, deletedAt, updatedAt }
          : c
      )
    );

    return { success: true };
  };

  const restoreCupon = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await restoreCuponService(id);

    setAllCupons((prev) =>
      prev.map((c) =>
        String(c.id) === String(id)
          ? { ...c, active, deleted, deletedAt, updatedAt }
          : c
      )
    );

    return { success: true };
  };

  const hardDeleteCupon = async (id) => {
    await hardDeleteCuponService(id);

    setAllCupons((prev) => prev.filter((c) => String(c.id) !== String(id)));

    return { success: true };
  };

  const clearCupons = async () => {
    const deletedCount = await clearAllCupons();

    setAllCupons([]);

    return deletedCount;
  };

  const seedAllCupons = async (list = []) => {
    const insertedCount = await seedCupons(list);

    await loadCupons();

    return insertedCount;
  };

  const resetCupons = async (newList = []) => {
    await clearAllCupons();

    await seedCupons(newList);

    await loadCupons();
  };

  return (
    <CuponsContext.Provider
      value={{
        cupons,
        allCupons,
        deletedCupons,
        loadingCupons,
        errorCupons,
        loadCupons,
        addCupon,
        updateCupon,
        deleteCupon: softDeleteCupon,
        softDeleteCupon,
        restoreCupon,
        hardDeleteCupon,
        clearCupons,
        seedAllCupons,
        resetCupons,
      }}
    >
      {children}
    </CuponsContext.Provider>
  );
}