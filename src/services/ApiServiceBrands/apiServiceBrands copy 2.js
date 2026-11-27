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

export const fetchBrands = async () => {
  const snapshot = await getDocs(brandsCollection);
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

export const createBrand = async (brandData) => {
  const payload = {
    ...brandData,
    deleted: Number(brandData.deleted) === 1 ? 1 : 0,
    deletedAt: brandData.deletedAt ?? null,
  };
  const docRef = await addDoc(brandsCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateBrand = async (id, updatedData) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
  const payload = {
    ...updatedData,
    updatedAt: new Date().toISOString(),
  };
  await updateDoc(brandRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteBrand = async (id) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();
  await updateDoc(brandRef, { deleted: 1, deletedAt });
  return { id: String(id), deleted: 1, deletedAt };
};

export const restoreBrand = async (id) => {
  const brandRef = doc(db, COLLECTION_NAME, String(id));
  await updateDoc(brandRef, { deleted: 0, deletedAt: null });
  return { id: String(id), deleted: 0, deletedAt: null };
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
  initialBrands.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const newDocRef = doc(brandsCollection);
    batch.set(newDocRef, {
      ...cleanItem,
      deleted: Number(cleanItem.deleted) === 1 ? 1 : 0,
      deletedAt: cleanItem.deletedAt ?? null,
    });
  });

  await batch.commit();
  return initialBrands.length;
};