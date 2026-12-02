/* ==========================================================================
  Componente FavoritesContext.jsx
  Descripción: Sub-contexto para la gestión de productos favoritos con
    persistencia en localStorage y sincronización inmediata y en login/logout
    con Firestore (users.favorites).
  Autor: Silvio Jorda
  Fecha: 2026-12-02
========================================================================== */

/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../Authentication/AuthContext';
import { updateUserFavorites } from '../../services/ApiServiceUsers/apiServiceUsers';

const FavoritesContext = createContext();

let registerFavoritesLogoutSync = null;

export const triggerFavoritesSyncBeforeLogout = async () => {
  if (typeof registerFavoritesLogoutSync === 'function') {
    await registerFavoritesLogoutSync();
  }
};

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error('useFavorites debe ser usado dentro de un FavoritesProvider');
  }

  return context;
}

const normalizeFavoritesArray = (list) => {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];

  for (const item of list) {
    const strId = String(item ?? '').trim();
    if (strId && !seen.has(strId)) {
      seen.add(strId);
      result.push(strId);
    }
  }

  return result;
};

const readLocalFavorites = () => {
  try {
    const savedFavorites = localStorage.getItem('techstore_favorites');
    if (!savedFavorites) return [];
    return normalizeFavoritesArray(JSON.parse(savedFavorites));
  } catch (e) {
    console.error('Error al cargar favoritos desde localStorage:', e);
    return [];
  }
};

export function FavoritesProvider({ children }) {
  const { user, loading: authLoading } = useAuth();

  const [favorites, setFavorites] = useState(() => readLocalFavorites());

  const favoritesRef = useRef(favorites);
  const userRef = useRef(user);
  const lastLoadedUserIdRef = useRef(null);

  // Sincronización de refs fuera del render
  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Sincronización automática de cada cambio de 'favorites' hacia localStorage
  useEffect(() => {
    try {
      localStorage.setItem('techstore_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.error('Error al guardar favoritos en localStorage:', e);
    }
  }, [favorites]);

  // Al iniciar sesión, sincronizamos favoritos de Firestore con posibles favoritos locales
  useEffect(() => {
    if (authLoading) return;

    if (user?.id) {
      if (lastLoadedUserIdRef.current !== String(user.id)) {
        const firestoreFavorites = normalizeFavoritesArray(user.favorites);
        const localGuestFavorites = normalizeFavoritesArray(favoritesRef.current);
        const mergedFavorites = normalizeFavoritesArray([
          ...firestoreFavorites,
          ...localGuestFavorites,
        ]);

        favoritesRef.current = mergedFavorites;
        setFavorites(mergedFavorites);
        lastLoadedUserIdRef.current = String(user.id);

        if (mergedFavorites.length !== firestoreFavorites.length) {
          updateUserFavorites(user.id, mergedFavorites).catch((err) => {
            console.error('Error al sincronizar favoritos iniciales en Firestore:', err);
          });
        }
      }
    } else if (lastLoadedUserIdRef.current !== null) {
      lastLoadedUserIdRef.current = null;
      favoritesRef.current = [];
      setFavorites([]);
      try {
        localStorage.removeItem('techstore_favorites');
      } catch (e) {
        console.error('Error al limpiar techstore_favorites en localStorage:', e);
      }
    }
  }, [user, authLoading]);

  // Guarda explícitamente una lista de favoritos en Firestore para un usuario dado
  const saveFavoritesToFirestore = useCallback(async (userId, itemsToSave) => {
    if (!userId) return;
    const safeFavorites = normalizeFavoritesArray(itemsToSave);
    await updateUserFavorites(userId, safeFavorites);
  }, []);

  // Registra el callback de respaldo que ejecutará AuthContext antes de signOut()
  useEffect(() => {
    registerFavoritesLogoutSync = async () => {
      const currentUser = userRef.current;
      if (currentUser?.id) {
        try {
          await updateUserFavorites(currentUser.id, favoritesRef.current);
        } catch (err) {
          console.error('Error al guardar favoritos en Firestore durante logout:', err);
        }
      }
    };

    return () => {
      registerFavoritesLogoutSync = null;
    };
  }, []);

  // Comprobar si un producto está en favoritos
  const isFavorite = (productId) => {
    const strId = String(productId ?? '').trim();
    if (!strId) return false;
    return favorites.some((id) => String(id) === strId);
  };

  // Alternar estado de favorito (Agregar / Quitar) con guardado inmediato en Firestore
  const toggleFavorite = async (productId) => {
    const strId = String(productId ?? '').trim();
    if (!strId) return;

    const currentList = favoritesRef.current;
    const exists = currentList.some((id) => String(id) === strId);
    const nextFavorites = exists
      ? currentList.filter((id) => String(id) !== strId)
      : [...currentList, strId];

    favoritesRef.current = nextFavorites;
    setFavorites(nextFavorites);

    const currentUser = userRef.current;
    if (currentUser?.id) {
      try {
        await updateUserFavorites(currentUser.id, nextFavorites);
      } catch (err) {
        console.error('Error al guardar favoritos en Firestore:', err);
      }
    }
  };

  // Vaciar / Limpiar favoritos (y si hay usuario logueado, refleja el vacío en Firestore)
  const clearFavorites = async () => {
    favoritesRef.current = [];
    setFavorites([]);
    try {
      localStorage.removeItem('techstore_favorites');
    } catch (e) {
      console.error('Error al limpiar techstore_favorites en localStorage:', e);
    }

    const currentUser = userRef.current;
    if (currentUser?.id) {
      try {
        await saveFavoritesToFirestore(currentUser.id, []);
      } catch (err) {
        console.error('Error al vaciar favoritos en Firestore:', err);
      }
    }
  };

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        isFavorite,
        toggleFavorite,
        clearFavorites,
        saveFavoritesToFirestore,
        favoritesCount: favorites.length,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}