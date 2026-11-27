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

/* ==========================================================================
  Servicio de Datos (apiServiceUsers.js)
  Responsabilidad: CRUD completo, borrado lógico, restauración, borrado físico,
    limpieza masiva, carga seed y persistencia de carrito/favoritos en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceUsers.js)
  Responsabilidad: CRUD completo, borrado lógico, restauración, borrado físico,
    limpieza masiva, carga seed y persistencia de carrito, favoritos y cupones
    en Firestore para Usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceUsers.js)
  Responsabilidad: CRUD completo, borrado lógico, restauración, borrado físico,
    limpieza masiva, carga seed y persistencia de carrito, favoritos y cupones
    en Firestore para Usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceUsers.js)
  Responsabilidad: CRUD completo, borrado lógico, restauración, borrado físico,
    limpieza masiva, carga seed y persistencia de carrito, favoritos y cupones
    en Firestore para Usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

import {
  collection,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

const COLLECTION_NAME = 'users';
const usersCollection = collection(db, COLLECTION_NAME);

const resolveStatusFlags = (data = {}) => {
  const isDeleted = Number(data.deleted) === 1 || data.active === false;
  return {
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
  };
};

const normalizeUserDoc = (document) => {
  const data = document.data() || {};
  const { active, deleted } = resolveStatusFlags(data);

  return {
    id: document.id,
    name: String(data.name ?? '').trim(),
    email: String(data.email ?? '').trim().toLowerCase(),
    role: data.role === 'admin' ? 'admin' : 'user',
    image: String(data.image ?? '').trim(),
    active,
    deleted,
    cart: Array.isArray(data.cart) ? data.cart : [],
    favorites: Array.isArray(data.favorites) ? data.favorites : [],
    coupons: Array.isArray(data.coupons) ? data.coupons : [],
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt ?? null,
    deletedAt: deleted === 1 ? (data.deletedAt ?? null) : null,
  };
};

// READ
export const fetchUsers = async () => {
  const snapshot = await getDocs(usersCollection);
  return snapshot.docs.map(normalizeUserDoc);
};

// CREATE
export const createUser = async (userData = {}) => {
  const now = new Date().toISOString();
  const { active, deleted } = resolveStatusFlags(userData);
  const customDocId = String(userData.uid || userData.id || '').trim();

  const payload = {
    name: String(userData.name ?? '').trim(),
    email: String(userData.email ?? '').trim().toLowerCase(),
    role: userData.role === 'admin' ? 'admin' : 'user',
    image: String(userData.image ?? '').trim(),
    active,
    deleted,
    cart: Array.isArray(userData.cart) ? userData.cart : [],
    favorites: Array.isArray(userData.favorites) ? userData.favorites : [],
    coupons: Array.isArray(userData.coupons) ? userData.coupons : [],
    createdAt: userData.createdAt || now,
    updatedAt: userData.updatedAt ?? null,
    deletedAt: deleted === 1 ? (userData.deletedAt || now) : null,
  };

  if (customDocId) {
    const userRef = doc(db, COLLECTION_NAME, customDocId);
    await setDoc(userRef, payload);
    return { id: customDocId, ...payload };
  }

  const docRef = await addDoc(usersCollection, payload);
  return { id: docRef.id, ...payload };
};

// UPDATE
export const updateUser = async (id, updatedData = {}) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  const hasStatusChange =
    updatedData.active !== undefined || updatedData.deleted !== undefined;

  const statusPayload = hasStatusChange
    ? (() => {
        const isDeleted =
          updatedData.deleted !== undefined
            ? Number(updatedData.deleted) === 1
            : updatedData.active === false;
        return {
          active: !isDeleted,
          deleted: isDeleted ? 1 : 0,
          deletedAt: isDeleted ? (updatedData.deletedAt || updatedAt) : null,
        };
      })()
    : {};

  const payload = {
    ...updatedData,
    ...(updatedData.name !== undefined
      ? { name: String(updatedData.name).trim() }
      : {}),
    ...(updatedData.email !== undefined
      ? { email: String(updatedData.email).trim().toLowerCase() }
      : {}),
    ...(updatedData.role !== undefined
      ? { role: updatedData.role === 'admin' ? 'admin' : 'user' }
      : {}),
    ...(updatedData.image !== undefined
      ? { image: String(updatedData.image).trim() }
      : {}),
    ...(updatedData.cart !== undefined
      ? { cart: Array.isArray(updatedData.cart) ? updatedData.cart : [] }
      : {}),
    ...(updatedData.favorites !== undefined
      ? { favorites: Array.isArray(updatedData.favorites) ? updatedData.favorites : [] }
      : {}),
    ...(updatedData.coupons !== undefined
      ? { coupons: Array.isArray(updatedData.coupons) ? updatedData.coupons : [] }
      : {}),
    ...statusPayload,
    updatedAt,
  };

  delete payload.id;
  delete payload.uid;
  delete payload.modificatedAt;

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

// BAJA LÓGICA (active = false, deleted = 1)
export const softDeleteUser = async (id) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();

  await updateDoc(userRef, {
    active: false,
    deleted: 1,
    deletedAt,
    updatedAt: deletedAt,
  });

  return {
    id: String(id),
    active: false,
    deleted: 1,
    deletedAt,
    updatedAt: deletedAt,
  };
};

// RESTAURACIÓN (active = true, deleted = 0)
export const restoreUser = async (id) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  await updateDoc(userRef, {
    active: true,
    deleted: 0,
    deletedAt: null,
    updatedAt,
  });

  return {
    id: String(id),
    active: true,
    deleted: 0,
    deletedAt: null,
    updatedAt,
  };
};

// BORRADO FÍSICO
export const hardDeleteUser = async (id) => {
  const userRef = doc(db, COLLECTION_NAME, String(id));
  await deleteDoc(userRef);
  return String(id);
};

// LIMPIEZA MASIVA
export const clearAllUsers = async () => {
  const snapshot = await getDocs(usersCollection);
  if (snapshot.empty) return 0;

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
  return snapshot.size;
};

// CARGA MASIVA (SEED)
export const seedUsers = async (initialUsers = []) => {
  if (!Array.isArray(initialUsers) || initialUsers.length === 0) return 0;

  const batch = writeBatch(db);
  const now = new Date().toISOString();

  initialUsers.forEach((item) => {
    const cleanItem = { ...item };
    const customId = String(cleanItem.uid || cleanItem.id || '').trim();
    delete cleanItem.id;
    delete cleanItem.uid;
    delete cleanItem.modificatedAt;

    const { active, deleted } = resolveStatusFlags(cleanItem);
    const targetRef = customId
      ? doc(db, COLLECTION_NAME, customId)
      : doc(usersCollection);

    batch.set(targetRef, {
      name: String(cleanItem.name ?? '').trim(),
      email: String(cleanItem.email ?? '').trim().toLowerCase(),
      role: cleanItem.role === 'admin' ? 'admin' : 'user',
      image: String(cleanItem.image ?? '').trim(),
      active,
      deleted,
      cart: Array.isArray(cleanItem.cart) ? cleanItem.cart : [],
      favorites: Array.isArray(cleanItem.favorites) ? cleanItem.favorites : [],
      coupons: Array.isArray(cleanItem.coupons) ? cleanItem.coupons : [],
      createdAt: cleanItem.createdAt || now,
      updatedAt: cleanItem.updatedAt ?? null,
      deletedAt: deleted === 1 ? (cleanItem.deletedAt || now) : null,
    });
  });

  await batch.commit();
  return initialUsers.length;
};