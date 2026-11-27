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

/* ==========================================================================
  Servicio de Datos (apiServiceTeam.js)
  Responsabilidad: CRUD, borrado lógico, restauración, borrado físico,
    limpieza masiva y carga seed en Firestore para Equipo.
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

const COLLECTION_NAME = 'teams';
const teamsCollection = collection(db, COLLECTION_NAME);

const normalizeTeamDoc = (document) => {
  const data = document.data() || {};
  const isDeleted = Number(data.deleted) === 1 || data.active === false;
  const image = String(data.image ?? data.photo ?? '').trim();

  return {
    id: document.id,
    name: String(data.name ?? '').trim(),
    role: String(data.role ?? '').trim().replace(/\s+/g, ' '),
    email: String(data.email ?? '').trim().toLowerCase(),
    linkedin: String(data.linkedin ?? '').trim(),
    github: String(data.github ?? '').trim(),
    bio: String(data.bio ?? '').trim(),
    image,
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    deletedAt: isDeleted ? (data.deletedAt ?? null) : null,
  };
};

export const fetchTeams = async () => {
  const snapshot = await getDocs(teamsCollection);
  return snapshot.docs.map(normalizeTeamDoc);
};

export const createTeam = async (teamData = {}) => {
  const now = new Date().toISOString();
  const isDeleted = Number(teamData.deleted) === 1 || teamData.active === false;

  const payload = {
    name: String(teamData.name ?? '').trim(),
    role: String(teamData.role ?? '').trim().replace(/\s+/g, ' '),
    email: String(teamData.email ?? '').trim().toLowerCase(),
    linkedin: String(teamData.linkedin ?? '').trim(),
    github: String(teamData.github ?? '').trim(),
    bio: String(teamData.bio ?? '').trim(),
    image: String(teamData.image ?? teamData.photo ?? '').trim(),
    active: !isDeleted,
    deleted: isDeleted ? 1 : 0,
    createdAt: teamData.createdAt || now,
    updatedAt: teamData.updatedAt ?? null,
    deletedAt: isDeleted ? (teamData.deletedAt || now) : null,
  };

  const docRef = await addDoc(teamsCollection, payload);
  return { id: docRef.id, ...payload };
};

export const updateTeam = async (id, updatedData = {}) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  const payload = {
    ...updatedData,
    ...(updatedData.name !== undefined ? { name: String(updatedData.name).trim() } : {}),
    ...(updatedData.role !== undefined
      ? { role: String(updatedData.role).trim().replace(/\s+/g, ' ') }
      : {}),
    ...(updatedData.email !== undefined
      ? { email: String(updatedData.email).trim().toLowerCase() }
      : {}),
    ...(updatedData.linkedin !== undefined
      ? { linkedin: String(updatedData.linkedin).trim() }
      : {}),
    ...(updatedData.github !== undefined
      ? { github: String(updatedData.github).trim() }
      : {}),
    ...(updatedData.bio !== undefined ? { bio: String(updatedData.bio).trim() } : {}),
    ...(updatedData.image !== undefined || updatedData.photo !== undefined
      ? { image: String(updatedData.image ?? updatedData.photo ?? '').trim() }
      : {}),
    updatedAt,
  };

  delete payload.id;
  delete payload.photo;

  await updateDoc(teamRef, payload);
  return { id: String(id), ...payload };
};

export const softDeleteTeam = async (id) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  const deletedAt = new Date().toISOString();

  await updateDoc(teamRef, {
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

export const restoreTeam = async (id) => {
  const teamRef = doc(db, COLLECTION_NAME, String(id));
  const updatedAt = new Date().toISOString();

  await updateDoc(teamRef, {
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
  const now = new Date().toISOString();

  initialTeams.forEach((item) => {
    const cleanItem = { ...item };
    delete cleanItem.id;

    const isDeleted = Number(cleanItem.deleted) === 1 || cleanItem.active === false;
    const newDocRef = doc(teamsCollection);

    batch.set(newDocRef, {
      name: String(cleanItem.name ?? '').trim(),
      role: String(cleanItem.role ?? '').trim().replace(/\s+/g, ' '),
      email: String(cleanItem.email ?? '').trim().toLowerCase(),
      linkedin: String(cleanItem.linkedin ?? '').trim(),
      github: String(cleanItem.github ?? '').trim(),
      bio: String(cleanItem.bio ?? '').trim(),
      image: String(cleanItem.image ?? cleanItem.photo ?? '').trim(),
      active: !isDeleted,
      deleted: isDeleted ? 1 : 0,
      createdAt: cleanItem.createdAt || now,
      updatedAt: cleanItem.updatedAt ?? null,
      deletedAt: isDeleted ? (cleanItem.deletedAt || now) : null,
    });
  });

  await batch.commit();
  return initialTeams.length;
};