/* ==========================================================================
  Servicio de Datos (apiServiceCategories.js)
  Descripcion: CRUD en Firestore para Categorías.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

// Importaciones
/* ==========================================================================
  Servicio de Datos (apiServiceCategories.js)
  Descripcion: CRUD, borrado lógico, restauración y borrado físico
    en Firestore para Categorías.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceCategories.js)
  Responsabilidad: CRUD, borrado lógico, restauración, borrado físico,
    limpieza masiva y carga seed en Firestore para Categorías.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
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

const COLLECTION_NAME = 'categories';
const categoriesCollection = collection(db, COLLECTION_NAME);

const buildSlug = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeCategoryDoc = (document) => {
  const data = document.data() || {};
  const isDeleted = Number(data.deleted) === 1 || data.active === false;
  const name = String(data.name ?? '').trim();

  return {
    id: document.id,
    name,
    slug: String(data.slug ?? '').trim().toLowerCase() || buildSlug(name),
    description: String(data.description ?? '').trim(),
    image: String(data.image ?? data.imageURL ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    deletedAt: isDeleted ? (data.deletedAt ?? null) : null,
  };
};

export const fetchCategories = async () => {
  const snapshot = await getDocs(categoriesCollection);
  return snapshot.docs.map(normalizeCategoryDoc);
};

export const createCategory = async (categoryData = {}) => {
  const now = new Date().toISOString();
  const isDeleted = Number(categoryData.deleted) === 1 || categoryData.active === false;
  const name = String(categoryData.name ?? '').trim();

  const payload = {
    name,
    slug: String(categoryData.slug ?? '').trim().toLowerCase() || buildSlug(name),
    description: String(categoryData.description ?? '').trim(),
    image: String(categoryData.image ?? categoryData.imageURL ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: categoryData.createdAt || now,
    updatedAt: categoryData.updatedAt ?? null,
    deletedAt: isDeleted ? (categoryData.deletedAt || now) : null,
  };

  const docRef = await addDoc(categoriesCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateCategory = async (id, updatedData = {}) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  const payload = {
    ...updatedData,
    ...(updatedData.name !== undefined ? { name: String(updatedData.name).trim() } : {}),
    ...(updatedData.slug !== undefined
      ? { slug: String(updatedData.slug).trim().toLowerCase() }
      : {}),
    ...(updatedData.description !== undefined
      ? { description: String(updatedData.description).trim() }
      : {}),
    ...(updatedData.image !== undefined || updatedData.imageURL !== undefined
      ? { image: String(updatedData.image ?? updatedData.imageURL ?? '').trim() }
      : {}),
    updatedAt,
  };

  delete payload.id;
  delete payload.imageURL;

  await updateDoc(categoryRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteCategory = async (id) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();

  await updateDoc(categoryRef, {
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

export const restoreCategory = async (id) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  await updateDoc(categoryRef, {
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

export const hardDeleteCategory = async (id) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  await deleteDoc(categoryRef);
  return String(id);
};

export const clearAllCategories = async () => {
  const snapshot = await getDocs(categoriesCollection);
  if (snapshot.empty) return 0;

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
  return snapshot.size;
};

export const seedCategories = async (initialCategories = []) => {
  if (!Array.isArray(initialCategories) || initialCategories.length === 0) return 0;

  const batch = writeBatch(db);
  const now = new Date().toISOString();

  initialCategories.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const isDeleted = Number(cleanItem.deleted) === 1 || cleanItem.active === false;
    const name = String(cleanItem.name ?? '').trim();
    const newDocRef = doc(categoriesCollection);

    batch.set(newDocRef, {
      name,
      slug: String(cleanItem.slug ?? '').trim().toLowerCase() || buildSlug(name),
      description: String(cleanItem.description ?? '').trim(),
      image: String(cleanItem.image ?? cleanItem.imageURL ?? '').trim(),
      active: !isDeleted,
      deleted: isDeleted ? 1 : 0,
      createdAt: cleanItem.createdAt || now,
      updatedAt: cleanItem.updatedAt ?? null,
      deletedAt: isDeleted ? (cleanItem.deletedAt || now) : null,
    });
  });

  await batch.commit();
  return initialCategories.length;
};