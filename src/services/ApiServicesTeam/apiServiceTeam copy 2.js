/* ==========================================================================
  Servicio de Datos (apiServicTeam.js)
  Responsabilidad: Obtención de datos externos o locales (Equipo)
========================================================================== */

// Obtener los datos de Equips
/* ==========================================================================
  Servicio de Datos (apiServiceTeam.js)
  Responsabilidad: CRUD, borrado lógico, restauración y borrado físico
    en Firestore para Equipo.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Servicio de Datos (apiServiceTeam.js)
  Responsabilidad: CRUD, borrado lógico, restauración y borrado físico
    en Firestore para Equipo.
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

const COLLECTION_NAME = 'teams';
const teamsCollection = collection(db, COLLECTION_NAME);

export const fetchTeams = async () => {
  const snapshot = await getDocs(teamsCollection);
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

export const createTeam = async (teamData) => {
  const payload = {
    ...teamData,
    deleted: Number(teamData.deleted) === 1 ? 1 : 0,
    deletedAt: teamData.deletedAt ?? null,
  };
  const docRef = await addDoc(teamsCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateTeam = async (id, updatedData) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  const payload = {
    ...updatedData,
    updatedAt: new Date().toISOString(),
  };
  await updateDoc(teamRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteTeam = async (id) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();
  await updateDoc(teamRef, { deleted: 1, deletedAt });
  return { id: String(id), deleted: 1, deletedAt };
};

export const restoreTeam = async (id) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  await updateDoc(teamRef, { deleted: 0, deletedAt: null });
  return { id: String(id), deleted: 0, deletedAt: null };
};

export const hardDeleteTeam = async (id) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  await deleteDoc(teamRef);
  return String(id);
};

export const clearAllTeams = async () => {
  const snapshot = await getDocs(teamsCollection);
  if (snapshot.empty) return 0;

  const batch = writeBatch(db);
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
  return snapshot.size;
};

export const seedTeams = async (initialTeams = []) => {
  if (!Array.isArray(initialTeams) || initialTeams.length === 0) return 0;

  const batch = writeBatch(db);
  initialTeams.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const newDocRef = doc(teamsCollection);
    batch.set(newDocRef, {
      ...cleanItem,
      deleted: Number(cleanItem.deleted) === 1 ? 1 : 0,
      deletedAt: cleanItem.deletedAt ?? null,
    });
  });

  await batch.commit();
  return initialTeams.length;
};