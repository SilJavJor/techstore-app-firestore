
/* ==========================================================================
  Componente CategoryContext.jsx
  Descripción: Sub-contexto independiente para la gestión de categorías
    con carga remota vía fetch ('/data/categories/categories.json'),
    operaciones CRUD completas y persistencia en localStorage.
  Autor: Silvio Jorda
  Fecha: 2026-09-30
========================================================================== */

/* ==========================================================================
  Componente CategoriesContext.jsx
  Descripción: Contexto de categorías con borrado lógico, restauración y
    borrado físico en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente CategoriesContext.jsx
  Descripción: Contexto de categorías con borrado lógico, restauración y
    borrado físico en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente CategoriesContext.jsx
  Descripción: Contexto de administración de categorías conectado a Firestore
    con CRUD, borrado lógico, restauración, borrado físico, limpieza y seed.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* eslint-disable react-hooks/set-state-in-effect */
// Importaciones
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { fetchCategories, createCategory, updateCategory as updateCategoryService,
  softDeleteCategory as softDeleteCategoryService, restoreCategory as restoreCategoryService,
  hardDeleteCategory as hardDeleteCategoryService, clearAllCategories, seedCategories,
} from '../../services/ApiServiceCategories/apiServiceCategories';

const CategoriesContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useCategories() {
  const context = useContext(CategoriesContext);

  if (!context) {
    throw new Error('useCategories debe ser usado dentro de un CategoriesProvider');
  }

  return context;
}

export function CategoriesProvider({ children }) {
  const [allCategories, setAllCategories] = useState([]);

  const [loadingCategories, setLoadingCategories] = useState(true);

  const [errorCategories, setErrorCategories] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);

    setErrorCategories(null);

    try {
      const data = await fetchCategories();

      setAllCategories(data);
    } catch (err) {
      console.error('Error cargando las categorías desde Firestore:', err);

      setErrorCategories(err.message);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const categories = useMemo(
    () => allCategories.filter((c) => Number(c.deleted) !== 1 && c.active !== false), [allCategories]
  );

  const deletedCategories = useMemo(
    () => allCategories.filter((c) => Number(c.deleted) === 1 || c.active === false), [allCategories]
  );

  const addCategory = async (newCategoryData) => {
    const created = await createCategory(newCategoryData);

    setAllCategories((prev) => [...prev, created]);

    return created;
  };

  const updateCategory = async (id, updatedData) => {
    const updated = await updateCategoryService(id, updatedData);

    setAllCategories((prev) =>
      prev.map((cat) => (String(cat.id) === String(id) ? { ...cat, ...updated } : cat))
    );

    return { success: true, category: updated };
  };

  const softDeleteCategory = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await softDeleteCategoryService(id);
    setAllCategories((prev) =>
      prev.map((c) =>
        String(c.id) === String(id)
          ? { ...c, active, deleted, deletedAt, updatedAt }
          : c
      )
    );

    return { success: true };
  };

  const restoreCategory = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await restoreCategoryService(id);
    setAllCategories((prev) =>
      prev.map((c) =>
        String(c.id) === String(id)
          ? { ...c, active, deleted, deletedAt, updatedAt }
          : c
      )
    );

    return { success: true };
  };

  const hardDeleteCategory = async (id) => {
    await hardDeleteCategoryService(id);
    setAllCategories((prev) => prev.filter((cat) => String(cat.id) !== String(id)));
    return { success: true };
  };

  const clearCategories = async () => {
    const deletedCount = await clearAllCategories();
    setAllCategories([]);
    return deletedCount;
  };

  const seedAllCategories = async (list = []) => {
    const insertedCount = await seedCategories(list);
    await loadCategories();
    return insertedCount;
  };

  const resetCategories = async (newList = []) => {
    await clearAllCategories();
    await seedCategories(newList);
    await loadCategories();
  };

  return (
    <CategoriesContext.Provider
      value={{
        categories,
        allCategories,
        deletedCategories,
        loadingCategories,
        errorCategories,
        loadCategories,
        addCategory,
        updateCategory,
        deleteCategory: softDeleteCategory,
        softDeleteCategory,
        restoreCategory,
        hardDeleteCategory,
        clearCategories,
        seedAllCategories,
        resetCategories,
      }}
    >
      {children}
    </CategoriesContext.Provider>
  );
}