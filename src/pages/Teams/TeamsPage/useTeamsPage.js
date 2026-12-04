/* ==========================================================================
  Hook: useTeamsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de integrantes del equipo.
    El alta y la edición se delegan a sus páginas dedicadas.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contexto
import { useTeam } from '../../../context/Teams/TeamsContext';

// Endpoint del archivo
const TEAM_SEED_ENDPOINT = '/data/team/team.json';

const INITIAL_CONFIRM_MODAL = {
  show: false,
  action: null,
  targetMember: null,
  seedList: null,
  title: '',
  message: '',
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
};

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

  const [statusFilter, setStatusFilter] = useState('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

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

  const handleSoftDelete = (targetMember) => {
    setConfirmModal({
      show: true,
      action: 'softDelete',
      targetMember,
      seedList: null,
      title: '¡ Confirmar Baja Lógica !',
      message: `¿ Aplicar BAJA LÓGICA del integrante "${targetMember.name}" ?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleRestore = (targetMember) => {
    setConfirmModal({
      show: true,
      action: 'restore',
      targetMember,
      seedList: null,
      title: '¡ Confirmar Restauración !',
      message: `¿ Restaurar al integrante "${targetMember.name}" ?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetMember) => {
    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetMember,
      seedList: null,
      title: '¡ Advertencia: Eliminación Definitiva !',
      message: `ADVERTENCIA: ¿Eliminar FÍSICAMENTE al integrante "${targetMember.name}"?\n\nEsta acción es irreversible.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSeedTeam = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'seed',
        targetMember: null,
        seedList,
        title: '¡ Confirmar Carga Masiva !',
        message: `¿ Ejecutar CARGA MASIVA de ${seedList.length} integrante(s) desde team.json ?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en la Carga!',
        message: err.message || 'No se pudo completar la carga.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleClearTeam = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetMember: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `ADVERTENCIA: ¿ Vaciar por completo la colección "Equipo" (${allTeam.length} documento(s)) ?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleResetTeam = async () => {
    try {
      setBulkBusy(true);
      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'reset',
        targetMember: null,
        seedList,
        title: '¡ Confirmar Reiniciar de Equipo !',
        message: `¿ Eliminar la colección "Equipo" y volver a cargar los ${seedList.length} integrante(s) base desde team.json?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reinicio !',
        message: err.message || 'No se pudo reiniciar la colección Equipo.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeConfirmModal = () => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  };

  const handleConfirmAction = async () => {
    const { action, targetMember, seedList } = confirmModal;

    closeConfirmModal();

    if (!action) return;

    if (action === 'softDelete' && targetMember) {
      try {
        setProcessingId(targetMember.id);
        await softDeleteTeamMember(targetMember.id);
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo dar de baja al integrante.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'restore' && targetMember) {
      try {
        setProcessingId(targetMember.id);
        await restoreTeamMember(targetMember.id);
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo restaurar al integrante.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'hardDelete' && targetMember) {
      try {
        setProcessingId(targetMember.id);
        await hardDeleteTeamMember(targetMember.id);
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo eliminar al integrante.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'seed' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        const count = await seedAllTeams(seedList);
        setModalConfig({
          show: true,
          title: '¡ Carga Completada !',
          message: `Se cargaron ${count} integrante(s) en la colección Equipo.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en la Carga !',
          message: err.message || 'No se pudo completar la carga.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'clear') {
      try {
        setBulkBusy(true);
        const count = await clearTeams();
        setModalConfig({
          show: true,
          title: '¡ Colección Eliminada !',
          message: `Se eliminaron ${count} documento(s) de la colección Equipo.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en la Eliminación !',
          message: err.message || 'No se pudo eliminar la colección Equipo.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'reset' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);
        await resetTeams(seedList);
        setModalConfig({
          show: true,
          title: '¡ Reinicio de Equipo Completado !',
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
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}