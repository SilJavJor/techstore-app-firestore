/* ==========================================================================
  Hook: useMaintenanceLoad.js
  Descripcion: Maneja la selección y restauración de datos semilla (seed)
    en Firestore, incluyendo Usuarios y Cupones.
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */

// Importaciones
import { useState } from 'react';

// Contextos
import { useBrands } from '../../context/Brands/BrandsContext';
import { useCategories } from '../../context/Categories/CategoriesContext';
import { useProducts } from '../../context/Products/ProductsContext';
import { useTeam } from '../../context/Teams/TeamsContext';
import { useCupons } from '../../context/Cupons/CuponsContext';
import { useUsers } from '../../context/Users/UsersContext';

const INITIAL_LOAD_KEYS = {
  brands: false,
  categories: false,
  products: false,
  team: false,
  cupons: false,
  users: false,
};

export function useMaintenanceLoad(setModalConfig) {
  const { resetBrands } = useBrands();

  const { resetCategories } = useCategories();

  const { resetProducts } = useProducts();

  const { resetTeams } = useTeam();

  const { resetCupons } = useCupons();

  const { resetUsers } = useUsers();

  const domainLoaders = {
    brands: resetBrands,
    categories: resetCategories,
    products: resetProducts,
    team: resetTeams,
    cupons: resetCupons,
    users: resetUsers,
  };

  const domainEndpoints = {
    brands: '/data/brands/brands.json',
    categories: '/data/categories/categories.json',
    products: '/data/products/products.json',
    team: '/data/team/team.json',
    cupons: '/data/cupons/cupons.json',
    users: '/data/users/users.json',
  };

  const [selectedLoadKeys, setSelectedLoadKeys] = useState(INITIAL_LOAD_KEYS);

  const [loadingSeedBusy, setLoadingSeedBusy] = useState(false);

  const handleLoadCheck = (e) => {
    const { name, checked } = e.target;

    setSelectedLoadKeys((prev) => ({ ...prev, [name]: checked }));
  };

  const handleSelectAllLoad = (value) => {
    setSelectedLoadKeys({
      brands: value,
      categories: value,
      products: value,
      team: value,
      cupons: value,
      users: value,
    });
  };

  const handleExecuteLoad = async () => {
    const keysToLoad = Object.keys(selectedLoadKeys).filter(
      (domain) => selectedLoadKeys[domain]
    );

    if (keysToLoad.length === 0) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Por favor, seleccioná al menos un dominio para cargar los datos iniciales.',
      });
      return;
    }

    try {
      setLoadingSeedBusy(true);

      for (const domain of keysToLoad) {
        const endpoint = domainEndpoints[domain];

        const loader = domainLoaders[domain];

        if (!endpoint || !loader) continue;

        const res = await fetch(endpoint);

        if (!res.ok) {
          throw new Error(`No se pudo obtener ${endpoint} (HTTP ${res.status}).`);
        }

        const data = await res.json();

        await loader(Array.isArray(data) ? data : []);
      }

      setSelectedLoadKeys(INITIAL_LOAD_KEYS);

      setModalConfig({
        show: true,
        title: '¡ Datos Restaurados !',
        message: `Se restablecieron exitosamente los datos semilla para: ${keysToLoad.join(', ')}.`,
      });
    } catch (error) {
      console.error('Error durante la restauración:', error);

      setModalConfig({
        show: true,
        title: '¡ Error al Cargar !',
        message: error.message || 'Ocurrió un error al restablecer los datos semilla.',
      });
    } finally {
      setLoadingSeedBusy(false);
    }
  };

  return {
    selectedLoadKeys,
    loadingSeedBusy,
    handleLoadCheck,
    handleSelectAllLoad,
    handleExecuteLoad,
  };
}