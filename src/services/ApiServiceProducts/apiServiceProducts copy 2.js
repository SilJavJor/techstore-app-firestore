/* ==========================================================================
  Servicio de Datos (apiServiceProducts.js)
  Responsabilidad: Obtención de datos externos o locales (Productos)
========================================================================== */

// Importaciones 
/* ==========================================================================
  Servicio de Datos (apiServiceProducts.js)
  Responsabilidad: Obtención y persistencia en Firestore (Productos)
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

// Obtiene todos los productos
export const fetchProducts = async () => {
  const snapshot = await getDocs(productsCollection);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
};

// Crea un producto nuevo
export const createProduct = async (productData) => {
  const docRef = await addDoc(productsCollection, productData);

  return { id: docRef.id, ...productData };
};

// Actualiza un producto existente
export const updateProduct = async (id, updatedData) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));

  await updateDoc(productRef, updatedData);

  return { id, ...updatedData };
};

// Borrado lógico (soft delete)
export const softDeleteProduct = async (id) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();

  await updateDoc(productRef, {
    deleted: 1,
    deletedAt,
  });

  return { id, deleted: 1, deletedAt };
};

// Restaurar desde papelera
export const restoreProduct = async (id) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));

  await updateDoc(productRef, {
    deleted: 0,
    deletedAt: null,
  });

  return { id, deleted: 0, deletedAt: null };
};

// Borrado físico definitivo (hard delete)
export const hardDeleteProduct = async (id) => {
  const productRef = doc(db, COLLECTION_NAME, String(id));

  await deleteDoc(productRef);

  return id;
};

// Alias por compatibilidad si se llama deleteProduct en algún lado
export const deleteProduct = hardDeleteProduct;

// Elimina todos los documentos de la colección products
export const clearAllProducts = async () => {
  const snapshot = await getDocs(productsCollection);

  if (snapshot.empty) {
    return 0;
  }

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => {
    batch.delete(document.ref);
  });

  await batch.commit();
  return snapshot.size;
};

// Carga masiva inicial desde el archivo JSON
export const seedProducts = async (initialProducts = []) => {
  if (!Array.isArray(initialProducts) || initialProducts.length === 0) return 0;

  const batch = writeBatch(db);
  initialProducts.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const newDocRef = doc(productsCollection);
    batch.set(newDocRef, {
      ...cleanItem,
      deleted: Number(cleanItem.deleted) === 1 ? 1 : 0,
      deletedAt: cleanItem.deletedAt ?? null,
    });
  });

  await batch.commit();
  return initialProducts.length;
};