/* ==========================================================================
  Hook: useMaintenanceStats.js
  Descripción: Audita y calcula cantidades en tiempo real desde los Contextos
    (Firestore y localStorage), incluyendo Usuarios y Cupones.
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */

// Importaciones
import { useMemo } from 'react';

// Contextos
import { useBrands } from '../../context/Brands/BrandsContext';
import { useCategories } from '../../context/Categories/CategoriesContext';
import { useProducts } from '../../context/Products/ProductsContext';
import { useTeam } from '../../context/Teams/TeamsContext';
import { useCupons } from '../../context/Cupons/CuponsContext';
import { useUsers } from '../../context/Users/UsersContext';
import { useFavorites } from '../../context/Favorites/FavoritesContext';
import { useCart } from '../../context/Cart/CartContext';

export function useMaintenanceStats() {
  const { brands } = useBrands();

  const { categories } = useCategories();

  const { products } = useProducts();

  const { team } = useTeam();

  const { cupons } = useCupons();

  const { users } = useUsers();

  const { favorites } = useFavorites();

  const { cart } = useCart();

  const stats = useMemo(() => {
    const cartCount = Array.isArray(cart)
      ? cart.reduce((acc, item) => acc + (item.quantity || 1), 0)
      : 0;

    return {
      brands: Array.isArray(brands) ? brands.length : 0,
      categories: Array.isArray(categories) ? categories.length : 0,
      products: Array.isArray(products) ? products.length : 0,
      team: Array.isArray(team) ? team.length : 0,
      cupons: Array.isArray(cupons) ? cupons.length : 0,
      users: Array.isArray(users) ? users.length : 0,
      favorites: Array.isArray(favorites) ? favorites.length : 0,
      cart: cartCount,
    };
  }, [brands, categories, products, team, cupons, users, favorites, cart]);

  return {
    stats,
    storageStats: stats,
  };
}