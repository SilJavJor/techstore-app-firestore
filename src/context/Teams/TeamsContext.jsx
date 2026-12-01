
/* ==========================================================================
  Componente TeamContext.jsx
  Descripción: Sub-contexto independiente para la gestión del equipo (Nosotros)
    con operaciones CRUD completas y persistencia local.
  Autor: Silvio Jorda
  Fecha: 2026-09-30
========================================================================== */

// Importaciones
/* ==========================================================================
  Componente TeamsContext.jsx
  Descripción: Contexto de equipo con borrado lógico, restauración y
    borrado físico en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente TeamsContext.jsx
  Descripción: Contexto de equipo con borrado lógico, restauración y
    borrado físico en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente TeamsContext.jsx
  Descripción: Contexto de administración de equipo conectado a Firestore
    con CRUD, borrado lógico, restauración, borrado físico, limpieza y seed.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* eslint-disable react-hooks/set-state-in-effect */
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchTeams,
  createTeam,
  updateTeam as updateTeamService,
  softDeleteTeam as softDeleteTeamService,
  restoreTeam as restoreTeamService,
  hardDeleteTeam as hardDeleteTeamService,
  clearAllTeams,
  seedTeams,
} from '../../services/ApiServicesTeam/apiServiceTeam';

const TeamsContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useTeam() {
  const context = useContext(TeamsContext);
  if (!context) {
    throw new Error('useTeam debe ser utilizado dentro de un TeamsProvider');
  }
  return context;
}

export function TeamsProvider({ children }) {
  const [allTeam, setAllTeam] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(true);
  const [errorTeam, setErrorTeam] = useState(null);

  const loadTeams = useCallback(async () => {
    setLoadingTeam(true);
    setErrorTeam(null);
    try {
      const data = await fetchTeams();
      setAllTeam(data);
    } catch (err) {
      console.error('Error al cargar el equipo desde Firestore:', err);
      setErrorTeam(err.message);
    } finally {
      setLoadingTeam(false);
    }
  }, []);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const team = useMemo(
    () => allTeam.filter((m) => Number(m.deleted) !== 1 && m.active !== false),
    [allTeam]
  );

  const deletedTeam = useMemo(
    () => allTeam.filter((m) => Number(m.deleted) === 1 || m.active === false),
    [allTeam]
  );

  const addTeamMember = async (memberData) => {
    const created = await createTeam(memberData);
    setAllTeam((prev) => [created, ...prev]);
    return created;
  };

  const updateTeamMember = async (id, updatedData) => {
    const updated = await updateTeamService(id, updatedData);
    setAllTeam((prev) =>
      prev.map((member) =>
        String(member.id) === String(id) ? { ...member, ...updated } : member
      )
    );
    return { success: true, member: updated };
  };

  const softDeleteTeamMember = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await softDeleteTeamService(id);
    setAllTeam((prev) =>
      prev.map((m) =>
        String(m.id) === String(id)
          ? { ...m, active, deleted, deletedAt, updatedAt }
          : m
      )
    );
    return { success: true };
  };

  const restoreTeamMember = async (id) => {
    const { active, deleted, deletedAt, updatedAt } = await restoreTeamService(id);
    setAllTeam((prev) =>
      prev.map((m) =>
        String(m.id) === String(id)
          ? { ...m, active, deleted, deletedAt, updatedAt }
          : m
      )
    );
    return { success: true };
  };

  const hardDeleteTeamMember = async (id) => {
    await hardDeleteTeamService(id);
    setAllTeam((prev) => prev.filter((member) => String(member.id) !== String(id)));
    return { success: true };
  };

  const clearTeams = async () => {
    const deletedCount = await clearAllTeams();
    setAllTeam([]);
    return deletedCount;
  };

  const seedAllTeams = async (list = []) => {
    const insertedCount = await seedTeams(list);
    await loadTeams();
    return insertedCount;
  };

  const resetTeams = async (newList = []) => {
    await clearAllTeams();
    await seedTeams(newList);
    await loadTeams();
  };

  return (
    <TeamsContext.Provider
      value={{
        team,
        allTeam,
        deletedTeam,
        loadingTeam,
        errorTeam,
        loadTeams,
        addTeamMember,
        updateTeamMember,
        deleteTeamMember: softDeleteTeamMember,
        softDeleteTeamMember,
        restoreTeamMember,
        hardDeleteTeamMember,
        clearTeams,
        seedAllTeams,
        resetTeams,
      }}
    >
      {children}
    </TeamsContext.Provider>
  );
}