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

export const fetchCategories = async () => {
  const snapshot = await getDocs(categoriesCollection);
  return snapshot.docs.map((document) => {
    const data = document.data();
    return {
      id: document.id,
      ...data,
      deleted: Number(data.deleted) === 1 ? 1 : 0,
      deletedAt: data.deletedAt ?? null,
    };
  });
};

export const createCategory = async (categoryData) => {
  const payload = {
    ...categoryData,
    deleted: Number(categoryData.deleted) === 1 ? 1 : 0,
    deletedAt: categoryData.deletedAt ?? null,
  };
  const docRef = await addDoc(categoriesCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateCategory = async (id, updatedData) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  const payload = {
    ...updatedData,
    updatedAt: new Date().toISOString(),
  };
  await updateDoc(categoryRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteCategory = async (id) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();
  await updateDoc(categoryRef, { deleted: 1, deletedAt });
  return { id: String(id), deleted: 1, deletedAt };
};

export const restoreCategory = async (id) => {
  const categoryRef = doc(db, COLLECTION_NAME, String(id));
  await updateDoc(categoryRef, { deleted: 0, deletedAt: null });
  return { id: String(id), deleted: 0, deletedAt: null };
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
  initialCategories.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const newDocRef = doc(categoriesCollection);
    batch.set(newDocRef, {
      ...cleanItem,
      deleted: Number(cleanItem.deleted) === 1 ? 1 : 0,
      deletedAt: cleanItem.deletedAt ?? null,
    });
  });
  await batch.commit();
  return initialCategories.length;
};