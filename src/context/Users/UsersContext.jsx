/* ==========================================================================
  Componente UsersContext.jsx
  Descripción: Contexto de administración de usuarios conectado a Firestore
    con soporte para borrado lógico, restauración, borrado físico y roles.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* eslint-disable react-hooks/set-state-in-effect */
/* ==========================================================================
  Componente UsersContext.jsx
  Descripción: Contexto de usuarios con borrado lógico, restauración,
    borrado físico y persistencia de carrito y favoritos en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-24
========================================================================== */

/* ==========================================================================
  Componente UsersContext.jsx
  Descripción: Contexto de administración de usuarios conectado a Firestore
    con CRUD, borrado lógico, restauración, borrado físico, limpieza y seed.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* eslint-disable react-hooks/set-state-in-effect */
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchUsers,
  createUser,
  updateUser as updateUserService,
  updateUserCart as updateUserCartService,
  updateUserFavorites as updateUserFavoritesService,
  softDeleteUser as softDeleteUserService,
  restoreUser as restoreUserService,
  hardDeleteUser as hardDeleteUserService,
  clearAllUsers,
  seedUsers,
} from '../../services/ApiServiceUsers/apiServiceUsers';

const UsersContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useUsers() {
  const context = useContext(UsersContext);
  if (!context) {
    throw new Error('useUsers debe ser usado dentro de un UsersProvider');
  }
  return context;
}

export function UsersProvider({ children }) {
  const [allUsers, setAllUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [errorUsers, setErrorUsers] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setErrorUsers(null);
    try {
      const data = await fetchUsers();
      setAllUsers(data);
    } catch (err) {
      console.error('Error cargando usuarios desde Firestore:', err);
      setErrorUsers(err.message);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const users = useMemo(
    () => allUsers.filter((u) => Number(u.deleted) !== 1 && u.active !== false),
    [allUsers]
  );

  const deletedUsers = useMemo(
    () => allUsers.filter((u) => Number(u.deleted) === 1 || u.active === false),
    [allUsers]
  );

  const addUser = async (newUserData) => {
    const created = await createUser(newUserData);
    setAllUsers((prev) => [created, ...prev]);
    return created;
  };

  const updateUser = async (id, updatedData) => {
    const updated = await updateUserService(id, updatedData);
    setAllUsers((prev) =>
      prev.map((u) => (String(u.id) === String(id) ? { ...u, ...updated } : u))
    );
    return { success: true, user: updated };
  };

  const changeUserRole = async (id, nextRole) => {
    const normalizedRole = nextRole === 'admin' ? 'admin' : 'user';
    return updateUser(id, { role: normalizedRole });
  };

  const setUserCart = async (id, cart) => {
    const updated = await updateUserCartService(id, cart);
    setAllUsers((prev) =>
      prev.map((u) =>
        String(u.id) === String(id)
          ? { ...u, cart: updated.cart, updatedAt: updated.updatedAt }
          : u
      )
    );
    return { success: true, cart: updated.cart };
  };

  const setUserFavorites = async (id, favorites) => {
    const updated = await updateUserFavoritesService(id, favorites);
    setAllUsers((prev) =>
      prev.map((u) =>
        String(u.id) === String(id)
          ? { ...u, favorites: updated.favorites, updatedAt: updated.updatedAt }
          : u
      )
    );
    return { success: true, favorites: updated.favorites };
  };

  const softDeleteUser = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await softDeleteUserService(id);
    setAllUsers((prev) =>
      prev.map((u) =>
        String(u.id) === String(id)
          ? { ...u, active, deleted, deletedAt, updatedAt }
          : u
      )
    );
    return { success: true };
  };

  const restoreUser = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await restoreUserService(id);
    setAllUsers((prev) =>
      prev.map((u) =>
        String(u.id) === String(id)
          ? { ...u, active, deleted, deletedAt, updatedAt }
          : u
      )
    );
    return { success: true };
  };

  const hardDeleteUser = async (id) => {
    await hardDeleteUserService(id);
    setAllUsers((prev) => prev.filter((u) => String(u.id) !== String(id)));
    return { success: true };
  };

  const clearUsers = async () => {
    const deletedCount = await clearAllUsers();
    setAllUsers([]);
    return deletedCount;
  };

  const loadSeedUsers = async (seedList = []) => {
    const insertedCount = await seedUsers(seedList);
    await loadUsers();
    return insertedCount;
  };

  const resetUsers = async (newList = []) => {
    await clearAllUsers();
    await seedUsers(newList);
    await loadUsers();
  };

  return (
    <UsersContext.Provider
      value={{
        users,
        allUsers,
        deletedUsers,
        loadingUsers,
        errorUsers,
        loadUsers,
        addUser,
        updateUser,
        changeUserRole,
        setUserCart,
        setUserFavorites,
        deleteUser: softDeleteUser,
        softDeleteUser,
        restoreUser,
        hardDeleteUser,
        clearUsers,
        loadSeedUsers,
        resetUsers,
      }}
    >
      {children}
    </UsersContext.Provider>
  );
}