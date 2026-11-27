/* ==========================================================================
  Servicio de Datos (apiServiceUsers.js)
  Responsabilidad: Lectura, cambio de rol, borrado lógico (deleted = 1),
    restauración y borrado físico en Firestore para la colección users.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceUsers.js)
  Responsabilidad: CRUD, borrado lógico, restauración, borrado físico y
    persistencia de carrito y favoritos en Firestore para Usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-24
========================================================================== */

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

const COLLECTION_NAME = 'users';
const usersCollection = collection(db, COLLECTION_NAME);

const normalizeUserDoc = (document) => {
  const data = document.data();
  return {
    id: document.id,
    ...data,
    name: String(data.name ?? '').trim(),
    email: String(data.email ?? '').trim().toLowerCase(),
    role: data.role === 'admin' ? 'admin' : 'user',
    deleted: Number(data.deleted) === 1 ? 1 : 0,
    deletedAt: data.deletedAt ?? null,
    cart: Array.isArray(data.cart) ? data.cart : [],
    favorites: Array.isArray(data.favorites) ? data.favorites : [],
    createdAt: data.createdAt ?? new Date().toISOString(),
    updatedAt: data.updatedAt ?? null,
  };
};

export const fetchUsers = async () => {
  const snapshot = await getDocs(usersCollection);
  return snapshot.docs.map(normalizeUserDoc);
};

export const createUser = async (userData) => {
  const now = new Date().toISOString();
  const payload = {
    name: String(userData.name ?? '').trim(),
    email: String(userData.email ?? '').trim().toLowerCase(),
    role: userData.role === 'admin' ? 'admin' : 'user',
    deleted: Number(userData.deleted) === 1 ? 1 : 0,
    deletedAt: userData.deletedAt ?? null,
    cart: Array.isArray(userData.cart) ? userData.cart : [],
    favorites: Array.isArray(userData.favorites) ? userData.favorites : [],
    createdAt: userData.createdAt || now,
    updatedAt: userData.updatedAt ?? null,
  };

  const docRef = await addDoc(usersCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateUser = async (id, updatedData) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const payload = {
    ...updatedData,
    ...(updatedData.email !== undefined
      ? { email: String(updatedData.email).trim().toLowerCase() }
      : {}),
    ...(updatedData.role !== undefined
      ? { role: updatedData.role === 'admin' ? 'admin' : 'user' }
      : {}),
    ...(updatedData.cart !== undefined
      ? { cart: Array.isArray(updatedData.cart) ? updatedData.cart : [] }
      : {}),
    ...(updatedData.favorites !== undefined
      ? { favorites: Array.isArray(updatedData.favorites) ? updatedData.favorites : [] }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  await updateDoc(userRef, payload);
  return { id: String(id), ...payload };
};

export const updateUserCart = async (id, cart = []) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const safeCart = Array.isArray(cart) ? cart : [];
  const updatedAt = new Date().toISOString();

  await updateDoc(userRef, {
    cart: safeCart,
    updatedAt,
  });

  return { id: String(id), cart: safeCart, updatedAt };
};

export const updateUserFavorites = async (id, favorites = []) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const safeFavorites = Array.isArray(favorites) ? favorites : [];
  const updatedAt = new Date().toISOString();

  await updateDoc(userRef, {
    favorites: safeFavorites,
    updatedAt,
  });

  return { id: String(id), favorites: safeFavorites, updatedAt };
};

export const softDeleteUser = async (id) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();
  await updateDoc(userRef, {
    deleted: 1,
    deletedAt,
    updatedAt: deletedAt,
  });
  return { id: String(id), deleted: 1, deletedAt };
};

export const restoreUser = async (id) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();
  await updateDoc(userRef, {
    deleted: 0,
    deletedAt: null,
    updatedAt,
  });
  return { id: String(id), deleted: 0, deletedAt: null };
};

export const hardDeleteUser = async (id) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  await deleteDoc(userRef);
  return String(id);
};

export const clearAllUsers = async () => {
  const snapshot = await getDocs(usersCollection);
  if (snapshot.empty) return 0;

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
  return snapshot.size;
};

export const seedUsers = async (initialUsers = []) => {
  if (!Array.isArray(initialUsers) || initialUsers.length === 0) return 0;

  const batch = writeBatch(db);
  const now = new Date().toISOString();

  initialUsers.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const newDocRef = doc(usersCollection);
    batch.set(newDocRef, {
      ...cleanItem,
      name: String(cleanItem.name ?? '').trim(),
      email: String(cleanItem.email ?? '').trim().toLowerCase(),
      role: cleanItem.role === 'admin' ? 'admin' : 'user',
      deleted: Number(cleanItem.deleted) === 1 ? 1 : 0,
      deletedAt: cleanItem.deletedAt ?? null,
      cart: Array.isArray(cleanItem.cart) ? cleanItem.cart : [],
      favorites: Array.isArray(cleanItem.favorites) ? cleanItem.favorites : [],
      createdAt: cleanItem.createdAt || now,
      updatedAt: cleanItem.updatedAt ?? null,
    });
  });

  await batch.commit();
  return initialUsers.length;
};