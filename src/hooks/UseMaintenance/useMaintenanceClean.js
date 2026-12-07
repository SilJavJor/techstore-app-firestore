/* ==========================================================================
  Hook: useMaintenanceClean.js
  Descripcion: Maneja la selección y limpieza selectiva de dominios
    (Firestore y localStorage), incluyendo Usuarios y Cupones.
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
import { useFavorites } from '../../context/Favorites/FavoritesContext';
import { useCart } from '../../context/Cart/CartContext';

const INITIAL_CLEAN_KEYS = {
  brands: false,
  categories: false,
  products: false,
  team: false,
  cupons: false,
  users: false,
  favorites: false,
  cart: false,
};

export function useMaintenanceClean(setModalConfig) {
  const { clearBrands } = useBrands();

  const { clearCategories } = useCategories();

  const { clearProducts } = useProducts();

  const { clearTeams } = useTeam();

  const { clearCupons } = useCupons();

  const { clearUsers } = useUsers();

  const { clearFavorites } = useFavorites();

  const { clearCart } = useCart();

  const domainCleaners = {
    brands: clearBrands,
    categories: clearCategories,
    products: clearProducts,
    team: clearTeams,
    cupons: clearCupons,
    users: clearUsers,
    favorites: clearFavorites,
    cart: clearCart,
  };

  const [selectedCleanKeys, setSelectedCleanKeys] = useState(INITIAL_CLEAN_KEYS);

  const [cleaningBusy, setCleaningBusy] = useState(false);

  const handleCleanCheck = (e) => {
    const { name, checked } = e.target;

    setSelectedCleanKeys((prev) => ({ ...prev, [name]: checked }));
  };

  const handleSelectAllClean = (value) => {
    setSelectedCleanKeys({
      brands: value,
      categories: value,
      products: value,
      team: value,
      cupons: value,
      users: value,
      favorites: value,
      cart: value,
    });
  };

  const handleExecuteClean = async () => {
    const keysToClean = Object.keys(selectedCleanKeys).filter(
      (domain) => selectedCleanKeys[domain]
    );

    if (keysToClean.length === 0) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Por favor, seleccioná al menos una sección para limpiar.',
      });

      return;
    }

    try {
      setCleaningBusy(true);

      for (const domain of keysToClean) {
        const cleaner = domainCleaners[domain];

        if (cleaner) {
          await cleaner();
        }
      }

      setSelectedCleanKeys(INITIAL_CLEAN_KEYS);

      setModalConfig({
        show: true,
        title: '¡ Limpieza Completada !',
        message: `Se limpiaron correctamente las secciones seleccionadas: ${keysToClean.join(', ')}.`,
      });
    } catch (error) {
      console.error('Error durante la limpieza:', error);

      setModalConfig({
        show: true,
        title: '¡ Error al Limpiar !',
        message: error.message || 'Ocurrió un error al intentar limpiar los datos seleccionados.',
      });
    } finally {
      setCleaningBusy(false);
    }
  };

  return {
    selectedCleanKeys,
    cleaningBusy,
    handleCleanCheck,
    handleSelectAllClean,
    handleExecuteClean,
  };
}