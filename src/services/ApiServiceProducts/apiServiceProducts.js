/* ==========================================================================
  Servicio de Datos (apiServiceProducts.js)
  Responsabilidad: Obtención de datos externos o locales (Productos)
========================================================================== */

// Importaciones 
/* ==========================================================================
  Servicio de Datos (apiServiceProducts.js)
  Responsabilidad: Obtención y persistencia en Firestore (Productos)
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceProducts.js)
  Responsabilidad: CRUD, borrado lógico, restauración, borrado físico,
    limpieza masiva y carga seed en Firestore para Productos.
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

const COLLECTION_NAME = 'products';
const productsCollection = collection(db, COLLECTION_NAME);

const toNonNegativeNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
};

const normalizeProductDoc = (document) => {
  const data = document.data() || {};
  const isDeleted = Number(data.deleted) === 1 || data.active === false;

  return {
    id: document.id,
    name: String(data.name ?? '').trim(),
    price: toNonNegativeNumber(data.price, 0),
    stock: toNonNegativeNumber(data.stock, 0),
    description: String(data.description ?? '').trim(),
    image: String(data.image ?? data.imageURL ?? '').trim(),
    brandId: String(data.brandId ?? data.id_marca ?? '').trim(),
    categoryId: String(data.categoryId ?? data.id_categorie ?? '').trim(),
    brandSlug: String(data.brandSlug ?? '').trim().toLowerCase(),
    categorySlug: String(data.categorySlug ?? '').trim().toLowerCase(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    deletedAt: isDeleted ? (data.deletedAt ?? null) : null,
  };
};

export const fetchProducts = async () => {
  const snapshot = await getDocs(productsCollection);
  return snapshot.docs.map(normalizeProductDoc);
};

export const createProduct = async (productData = {}) => {
  const now = new Date().toISOString();
  const isDeleted = Number(productData.deleted) === 1 || productData.active === false;

  const payload = {
    name: String(productData.name ?? '').trim(),
    price: toNonNegativeNumber(productData.price, 0),
    stock: toNonNegativeNumber(productData.stock, 0),
    description: String(productData.description ?? '').trim(),
    image: String(productData.image ?? productData.imageURL ?? '').trim(),
    brandId: String(productData.brandId ?? productData.id_marca ?? '').trim(),
    categoryId: String(productData.categoryId ?? productData.id_categorie ?? '').trim(),
    brandSlug: String(productData.brandSlug ?? '').trim().toLowerCase(),
    categorySlug: String(productData.categorySlug ?? '').trim().toLowerCase(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: productData.createdAt || now,
    updatedAt: productData.updatedAt ?? null,
    deletedAt: isDeleted ? (productData.deletedAt || now) : null,
  };

  const docRef = await addDoc(productsCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateProduct = async (id, updatedData = {}) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  const payload = {
    ...updatedData,
    ...(updatedData.name !== undefined ? { name: String(updatedData.name).trim() } : {}),
    ...(updatedData.price !== undefined
      ? { price: toNonNegativeNumber(updatedData.price, 0) }
      : {}),
    ...(updatedData.stock !== undefined
      ? { stock: toNonNegativeNumber(updatedData.stock, 0) }
      : {}),
    ...(updatedData.description !== undefined
      ? { description: String(updatedData.description).trim() }
      : {}),
    ...(updatedData.image !== undefined || updatedData.imageURL !== undefined
      ? { image: String(updatedData.image ?? updatedData.imageURL ?? '').trim() }
      : {}),
    ...(updatedData.brandId !== undefined || updatedData.id_marca !== undefined
      ? { brandId: String(updatedData.brandId ?? updatedData.id_marca ?? '').trim() }
      : {}),
    ...(updatedData.categoryId !== undefined || updatedData.id_categorie !== undefined
      ? {
          categoryId: String(updatedData.categoryId ?? updatedData.id_categorie ?? '').trim(),
        }
      : {}),
    ...(updatedData.brandSlug !== undefined
      ? { brandSlug: String(updatedData.brandSlug).trim().toLowerCase() }
      : {}),
    ...(updatedData.categorySlug !== undefined
      ? { categorySlug: String(updatedData.categorySlug).trim().toLowerCase() }
      : {}),
    updatedAt,
  };

  delete payload.id;
  delete payload.imageURL;
  delete payload.id_marca;
  delete payload.id_categorie;

  await updateDoc(productRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteProduct = async (id) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();

  await updateDoc(productRef, {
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

export const restoreProduct = async (id) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  await updateDoc(productRef, {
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

export const hardDeleteProduct = async (id) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));
  await deleteDoc(productRef);
  return String(id);
};

export const deleteProduct = hardDeleteProduct;

export const clearAllProducts = async () => {
  const snapshot = await getDocs(productsCollection);
  if (snapshot.empty) return 0;

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
  return snapshot.size;
};

export const seedProducts = async (initialProducts = []) => {
  if (!Array.isArray(initialProducts) || initialProducts.length === 0) return 0;

  const batch = writeBatch(db);
  const now = new Date().toISOString();

  initialProducts.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const isDeleted = Number(cleanItem.deleted) === 1 || cleanItem.active === false;
    const newDocRef = doc(productsCollection);

    batch.set(newDocRef, {
      name: String(cleanItem.name ?? '').trim(),
      price: toNonNegativeNumber(cleanItem.price, 0),
      stock: toNonNegativeNumber(cleanItem.stock, 0),
      description: String(cleanItem.description ?? '').trim(),
      image: String(cleanItem.image ?? cleanItem.imageURL ?? '').trim(),
      brandId: String(cleanItem.brandId ?? cleanItem.id_marca ?? '').trim(),
      categoryId: String(cleanItem.categoryId ?? cleanItem.id_categorie ?? '').trim(),
      brandSlug: String(cleanItem.brandSlug ?? '').trim().toLowerCase(),
      categorySlug: String(cleanItem.categorySlug ?? '').trim().toLowerCase(),
      active: !isDeleted,
      deleted: isDeleted ? 1 : 0,
      createdAt: cleanItem.createdAt || now,
      updatedAt: cleanItem.updatedAt ?? null,
      deletedAt: isDeleted ? (cleanItem.deletedAt || now) : null,
    });
  });

  await batch.commit();
  return initialProducts.length;
};