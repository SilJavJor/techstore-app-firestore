/* ==========================================================================
  Hook: useTeamsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de integrantes del equipo.
    El alta y la edición se delegan a sus páginas dedicadas.
  Autor: Silvio Jorda
  Fecha: 2026-11-27
========================================================================== */

import { useState, useMemo } from 'react';
import { useTeam } from '../../../context/Teams/TeamsContext';

const TEAM_SEED_ENDPOINT = '/data/team/team.json';

export function useTeamsPage() {
  const {
    team,
    allTeam,
    deletedTeam,
    loadingTeam,
    errorTeam,
    loadTeams,
    softDeleteTeamMember,
    restoreTeamMember,
    hardDeleteTeamMember,
    clearTeams,
    seedAllTeams,
    resetTeams,
  } = useTeam();

  const [statusFilter, setStatusFilter] = useState('active'); // 'all' | 'active' | 'deleted'
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const filteredTeam = useMemo(() => {
    return allTeam.filter((member) => {
      const isDeleted = Number(member.deleted) === 1 || member.active === false;

      if (statusFilter === 'active' && isDeleted) return false;
      if (statusFilter === 'deleted' && !isDeleted) return false;

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchesName = (member.name || '').toLowerCase().includes(q);
        const matchesRole = (member.role || '').toLowerCase().includes(q);
        const matchesEmail = (member.email || '').toLowerCase().includes(q);
        const matchesBio = (member.bio || '').toLowerCase().includes(q);
        if (!matchesName && !matchesRole && !matchesEmail && !matchesBio) return false;
      }

      return true;
    });
  }, [allTeam, statusFilter, searchTerm]);

  const fetchSeedData = async () => {
    const res = await fetch(TEAM_SEED_ENDPOINT);
    if (!res.ok) {
      throw new Error(`No se pudo obtener ${TEAM_SEED_ENDPOINT} (HTTP ${res.status}).`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  const handleSoftDelete = async (targetMember) => {
    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) al integrante "${targetMember.name}"?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetMember.id);
      await softDeleteTeamMember(targetMember.id);
      setModalConfig({
        show: true,
        title: '¡ Baja Lógica Aplicada !',
        message: `El integrante "${targetMember.name}" fue movido a inactivos.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo dar de baja al integrante.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestore = async (targetMember) => {
    const confirmed = window.confirm(
      `¿Restaurar al integrante "${targetMember.name}" (active = true, deleted = 0)?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetMember.id);
      await restoreTeamMember(targetMember.id);
      setModalConfig({
        show: true,
        title: '¡ Integrante Restaurado !',
        message: `El integrante "${targetMember.name}" volvió a estado activo.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo restaurar al integrante.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleHardDelete = async (targetMember) => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Eliminar FÍSICAMENTE de Firestore al integrante "${targetMember.name}"?\n\nEsta acción es irreversible.`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetMember.id);
      await hardDeleteTeamMember(targetMember.id);
      setModalConfig({
        show: true,
        title: '¡ Integrante Eliminado !',
        message: `El integrante "${targetMember.name}" fue eliminado definitivamente de Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo eliminar al integrante.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSeedTeam = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();
      const confirmed = window.confirm(
        `¿Ejecutar CARGA MASIVA (seed) de ${seedList.length} integrante(s) desde team.json hacia Firestore?`
      );
      if (!confirmed) return;

      const count = await seedAllTeams(seedList);
      setModalConfig({
        show: true,
        title: '¡ Carga Seed Completada !',
        message: `Se cargaron ${count} integrante(s) en la colección team de Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Carga Seed !',
        message: err.message || 'No se pudo completar la carga seed.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleClearTeam = async () => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Vaciar por completo la colección "team" en Firestore (${allTeam.length} documento(s))?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const count = await clearTeams();
      setModalConfig({
        show: true,
        title: '¡ Colección Limpiada !',
        message: `Se eliminaron ${count} documento(s) de la colección team en Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Limpieza !',
        message: err.message || 'No se pudo limpiar la colección team.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleResetTeam = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();
      const confirmed = window.confirm(
        `¿Limpiar la colección "team" y volver a cargar los ${seedList.length} integrante(s) base desde team.json?`
      );
      if (!confirmed) return;

      await resetTeams(seedList);
      setModalConfig({
        show: true,
        title: '¡ Reset de Equipo Completado !',
        message: 'La colección team fue reiniciada con los datos de team.json.',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reset !',
        message: err.message || 'No se pudo reiniciar la colección team.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
  };

  return {
    filteredTeam,
    totalCount: allTeam.length,
    activeCount: team.length,
    deletedCount: deletedTeam.length,
    loadingTeam,
    errorTeam,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadTeam: loadTeams,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedTeam,
    handleClearTeam,
    handleResetTeam,
    modalConfig,
    closeModal,
  };
}