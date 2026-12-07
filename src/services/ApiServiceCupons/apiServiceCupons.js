/* ==========================================================================
  Servicio de Datos (apiServiceCupons.js)
  Responsabilidad: CRUD, borrado lógico, restauración, borrado físico,
    limpieza masiva y carga seed en Firestore para Cupones.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

// Importaciones
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, writeBatch,
  } from 'firebase/firestore';
import { db } from '../../firebase/config';

const COLLECTION_NAME = 'cupons';

const cuponsCollection = collection(db, COLLECTION_NAME);

const normalizeExpiration = (value) => {

  if (!value) return null;

  const trimmed = String(value).trim();

  return trimmed === '' ? null : trimmed;
};

const normalizeCuponDoc = (document) => {
  const data = document.data() || {};

  const isDeleted = Number(data.deleted) === 1 || data.active === false;

  return {
    id: document.id,
    identifier: String(data.identifier ?? '').trim().toUpperCase(),
    description: String(data.description ?? '').trim(),
    image: String(data.image ?? data.imageURL ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    expiration: normalizeExpiration(data.expiration),
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    deletedAt: isDeleted ? (data.deletedAt ?? null) : null,
  };
};

export const fetchCupons = async () => {
  const snapshot = await getDocs(cuponsCollection);

  return snapshot.docs.map(normalizeCuponDoc);
};

export const createCupon = async (cuponData = {}) => {
  const now = new Date().toISOString();

  const isDeleted = Number(cuponData.deleted) === 1 || cuponData.active === false;

  const payload = {
    identifier: String(cuponData.identifier ?? '').trim().toUpperCase(),
    description: String(cuponData.description ?? '').trim(),
    image: String(cuponData.image ?? cuponData.imageURL ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    expiration: normalizeExpiration(cuponData.expiration),
    createdAt: cuponData.createdAt || now,
    updatedAt: cuponData.updatedAt ?? null,
    deletedAt: isDeleted ? (cuponData.deletedAt || now) : null,
  };

  const docRef = await addDoc(cuponsCollection, payload);

  return { id: docRef.id, ...payload };
};

export const updateCupon = async (id, updatedData = {}) => {
  const cuponRef = doc(db, COLLECTION_NAME, String(id));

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
    ...(updatedData.identifier !== undefined
      ? { identifier: String(updatedData.identifier).trim().toUpperCase() }
      : {}),
    ...(updatedData.description !== undefined
      ? { description: String(updatedData.description).trim() }
      : {}),
    ...(updatedData.image !== undefined || updatedData.imageURL !== undefined
      ? { image: String(updatedData.image ?? updatedData.imageURL ?? '').trim() }
      : {}),
    ...(updatedData.expiration !== undefined
      ? { expiration: normalizeExpiration(updatedData.expiration) }
      : {}),
    ...statusPayload,
    updatedAt,
  };

  delete payload.id;

  delete payload.imageURL;

  await updateDoc(cuponRef, payload);

  return { id: String(id), ...payload };
};

export const softDeleteCupon = async (id) => {
  const cuponRef = doc(db, COLLECTION_NAME, String(id));

  const deletedAt = new Date().toISOString();

  await updateDoc(cuponRef, {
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

export const restoreCupon = async (id) => {
  const cuponRef = doc(db, COLLECTION_NAME, String(id));

  const updatedAt = new Date().toISOString();

  await updateDoc(cuponRef, {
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

export const hardDeleteCupon = async (id) => {
  const cuponRef = doc(db, COLLECTION_NAME, String(id));

  await deleteDoc(cuponRef);

  return String(id);
};

export const clearAllCupons = async () => {
  const snapshot = await getDocs(cuponsCollection);

  if (snapshot.empty) return 0;

  const batch = writeBatch(db);

  snapshot.docs.forEach((document) => batch.delete(document.ref));

  await batch.commit();

  return snapshot.size;
};

export const seedCupons = async (initialCupons = []) => {
  if (!Array.isArray(initialCupons) || initialCupons.length === 0) return 0;

  const batch = writeBatch(db);

  const now = new Date().toISOString();

  initialCupons.forEach((item) => {
    const cleanItem = { ...item };

    delete cleanItem.id;

    const isDeleted = Number(cleanItem.deleted) === 1 || cleanItem.active === false;

    const newDocRef = doc(cuponsCollection);

    batch.set(newDocRef, {
      identifier: String(cleanItem.identifier ?? '').trim().toUpperCase(),
      description: String(cleanItem.description ?? '').trim(),
      image: String(cleanItem.image ?? cleanItem.imageURL ?? '').trim(),
      active: !isDeleted,
      deleted: isDeleted ? 1 : 0,
      expiration: normalizeExpiration(cleanItem.expiration),
      createdAt: cleanItem.createdAt || now,
      updatedAt: cleanItem.updatedAt ?? null,
      deletedAt: isDeleted ? (cleanItem.deletedAt || now) : null,
    });
  });

  await batch.commit();
  
  return initialCupons.length;
};