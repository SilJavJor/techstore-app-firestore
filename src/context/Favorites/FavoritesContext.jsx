
/* ==========================================================================
  Componente FavoritesContext.jsx
  Descripción: Sub-contexto independiente para la gestión de productos 
    favoritos con persistencia local en localStorage.
  Autor: Silvio Jorda
  Fecha: 2026-10-23
========================================================================== */

/* eslint-disable react-refresh/only-export-components */
/* ==========================================================================
  Componente FavoritesContext.jsx
  Descripción: Sub-contexto para la gestión de productos favoritos con
    persistencia en localStorage y sincronización con Firestore
    (users.favorites) en login/logout.
  Autor: Silvio Jorda
  Fecha: 2026-12-01
========================================================================== */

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

  // Al iniciar sesión (cuando user?.id cambia), cargamos los favoritos guardados en Firestore
  useEffect(() => {
    if (authLoading) return;

    if (user?.id) {
      if (lastLoadedUserIdRef.current !== String(user.id)) {
        const firestoreFavorites = normalizeFavoritesArray(user.favorites);
        setFavorites(firestoreFavorites);
        lastLoadedUserIdRef.current = String(user.id);
      }
    } else if (lastLoadedUserIdRef.current !== null) {
      lastLoadedUserIdRef.current = null;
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

  // Registra el callback que ejecutará AuthContext antes de signOut()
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

  // Alternar estado de favorito (Agregar / Quitar)
  const toggleFavorite = (productId) => {
    const strId = String(productId ?? '').trim();
    if (!strId) return;

    setFavorites((prev) => {
      const exists = prev.some((id) => String(id) === strId);
      return exists
        ? prev.filter((id) => String(id) !== strId)
        : [...prev, strId];
    });
  };

  // Vaciar / Limpiar favoritos (y si hay usuario logueado, refleja el vacío en Firestore)
  const clearFavorites = async () => {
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