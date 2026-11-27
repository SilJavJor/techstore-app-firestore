/* ==========================================================================
  Servicio de Datos (apiServiceCategories.js)
  Responsabilidad: Obtención de datos externos o locales (Categorias)
========================================================================== */

// Importaciones
/* ==========================================================================
  Servicio de Datos (apiServiceBrands.js)
  Responsabilidad: CRUD, borrado lógico, restauración y borrado físico
    en Firestore para Marcas.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceBrands.js)
  Responsabilidad: CRUD, borrado lógico, restauración y borrado físico
    en Firestore para Marcas.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceBrands.js)
  Responsabilidad: CRUD, borrado lógico, restauración, borrado físico,
    limpieza masiva y carga seed en Firestore para Marcas.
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

const COLLECTION_NAME = 'brands';
const brandsCollection = collection(db, COLLECTION_NAME);

const normalizeBrandDoc = (document) => {
  const data = document.data() || {};
  const isDeleted = Number(data.deleted) === 1 || data.active === false;

  return {
    id: document.id,
    name: String(data.name ?? '').trim(),
    slug: String(data.slug ?? '').trim().toLowerCase(),
    description: String(data.description ?? '').trim(),
    image: String(data.image ?? data.imageURL ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    deletedAt: isDeleted ? (data.deletedAt ?? null) : null,
  };
};

export const fetchBrands = async () => {
  const snapshot = await getDocs(brandsCollection);
  return snapshot.docs.map(normalizeBrandDoc);
};

export const createBrand = async (brandData = {}) => {
  const now = new Date().toISOString();
  const isDeleted = Number(brandData.deleted) === 1 || brandData.active === false;

  const payload = {
    name: String(brandData.name ?? '').trim(),
    slug: String(brandData.slug ?? '').trim().toLowerCase(),
    description: String(brandData.description ?? '').trim(),
    image: String(brandData.image ?? brandData.imageURL ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: brandData.createdAt || now,
    updatedAt: brandData.updatedAt ?? null,
    deletedAt: isDeleted ? (brandData.deletedAt || now) : null,
  };

  const docRef = await addDoc(brandsCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateBrand = async (id, updatedData = {}) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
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

  await updateDoc(brandRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteBrand = async (id) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();

  await updateDoc(brandRef, {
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

export const restoreBrand = async (id) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  await updateDoc(brandRef, {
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

export const hardDeleteBrand = async (id) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
  await deleteDoc(brandRef);
  return String(id);
};

export const clearAllBrands = async () => {
  const snapshot = await getDocs(brandsCollection);
  if (snapshot.empty) return 0;

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
  return snapshot.size;
};

export const seedBrands = async (initialBrands = []) => {
  if (!Array.isArray(initialBrands) || initialBrands.length === 0) return 0;

  const batch = writeBatch(db);
  const now = new Date().toISOString();

  initialBrands.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const isDeleted = Number(cleanItem.deleted) === 1 || cleanItem.active === false;
    const newDocRef = doc(brandsCollection);

    batch.set(newDocRef, {
      name: String(cleanItem.name ?? '').trim(),
      slug: String(cleanItem.slug ?? '').trim().toLowerCase(),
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
  return initialBrands.length;
};