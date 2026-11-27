/* ==========================================================================
  Componente AuthContext.jsx
  Descripcion: 
  Autor: Silvio Jorda 
  Date: 2026-09-30
========================================================================== */

/* ==========================================================================
  Componente AuthContext.jsx
  Descripción: Contexto de autenticación y autorización integrado con
    Firebase Authentication y la colección `users` en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-24
========================================================================== */

/* ==========================================================================
  Componente AuthContext.jsx
  Descripción: Contexto de autenticación y autorización integrado con
    Firebase Authentication y la colección `users` en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Componente AuthContext.jsx
  Descripción: Contexto de autenticación y autorización integrado con
    Firebase Authentication y la colección `users` en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Hook: useRegisterPage.js
  Descripción: Encapsula el registro de usuarios en Firebase Auth y Firestore
    a través de AuthContext, sincronizando también el listado de usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

// Importaciones
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../../firebase/config';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

async function fetchUserProfileFromFirestore(firebaseUser) {
  if (!firebaseUser) return null;

  const byUidRef = doc(db, 'users', firebaseUser.uid);
  const byUidSnap = await getDoc(byUidRef);

  if (byUidSnap.exists()) {
    return {
      id: byUidSnap.id,
      ...byUidSnap.data(),
    };
  }

  if (firebaseUser.email) {
    const normalizedEmail = String(firebaseUser.email).trim().toLowerCase();
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', normalizedEmail));
    const querySnap = await getDocs(q);

    if (!querySnap.empty) {
      const firstDoc = querySnap.docs[0];
      return {
        id: firstDoc.id,
        ...firstDoc.data(),
      };
    }
  }

  return null;
}

const isUserDisabled = (profileDoc) => {
  if (!profileDoc) return true;
  if (Number(profileDoc.deleted) === 1) return true;
  if (profileDoc.active === false) return true;
  return false;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const buildSessionUser = useCallback((firebaseUser, profileDoc) => {
    if (isUserDisabled(profileDoc)) {
      return null;
    }

    const role = profileDoc?.role === 'admin' ? 'admin' : 'user';

    return {
      id: profileDoc?.id ?? firebaseUser.uid,
      uid: firebaseUser.uid,
      email: String(profileDoc?.email ?? firebaseUser.email ?? '').trim().toLowerCase(),
      name: profileDoc?.name ?? firebaseUser.displayName ?? '',
      role,
      active: true,
      deleted: 0,
      cart: Array.isArray(profileDoc?.cart) ? profileDoc.cart : [],
      favorites: Array.isArray(profileDoc?.favorites) ? profileDoc.favorites : [],
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setAuthError(null);

      try {
        if (!firebaseUser) {
          setUser(null);
          return;
        }

        const profileDoc = await fetchUserProfileFromFirestore(firebaseUser);

        if (!profileDoc) {
          setUser(null);
          return;
        }

        if (isUserDisabled(profileDoc)) {
          await signOut(auth);
          setUser(null);
          setAuthError('El usuario se encuentra inactivo o dado de baja.');
          return;
        }

        setUser(buildSessionUser(firebaseUser, profileDoc));
      } catch (err) {
        console.error('Error al sincronizar sesión con Firestore:', err);
        setAuthError(err.message);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [buildSessionUser]);

  const login = async (email, password) => {
    setAuthError(null);
    setLoading(true);
    try {
      const normalizedEmail = String(email ?? '').trim().toLowerCase();
      const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const profileDoc = await fetchUserProfileFromFirestore(credential.user);

      if (!profileDoc) {
        await signOut(auth);
        setUser(null);
        const msg = 'No se encontró un perfil de usuario habilitado en Firestore.';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      if (isUserDisabled(profileDoc)) {
        await signOut(auth);
        setUser(null);
        const msg = 'El usuario se encuentra inactivo o dado de baja.';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      const sessionUser = buildSessionUser(credential.user, profileDoc);
      setUser(sessionUser);
      return { success: true, user: sessionUser };
    } catch (err) {
      console.error('Error en login:', err);
      setAuthError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
    setUser(null);
  };

  const isAdmin = useMemo(() => user?.role === 'admin', [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        loading,
        authError,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}