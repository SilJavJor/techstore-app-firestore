/* ==========================================================================
  Hook: useTeamsPage.js
  Descripción: Gestiona listado, búsqueda, borrado lógico, restauración,
    borrado físico, carga seed y limpieza masiva de integrantes del equipo en
    Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useMemo, useCallback } from 'react';

// Contexto
import { useTeam } from '../../../context/Teams/TeamsContext';

// Archivo
const TEAM_DATA = '/data/team/team.json';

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

export const formatTeamDeletedDate = (deletedAt) => {
  if (!deletedAt) return '';
  const parsedDate =
    typeof deletedAt?.toDate === 'function' ? deletedAt.toDate() : new Date(deletedAt);
  return Number.isNaN(parsedDate.getTime())
    ? ''
    : parsedDate.toLocaleDateString('es-AR');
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
  const [dismissedError, setDismissedError] = useState(null);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

  const showLoadErrorModal = Boolean(errorTeam) && dismissedError !== errorTeam;

  const activeModal = modalConfig.show
    ? modalConfig
    : showLoadErrorModal
      ? {
          show: true,
          title: '¡ Error al Cargar Equipo !',
          message: `No se pudieron cargar los integrantes desde Firestore: ${errorTeam}`,
        }
      : { show: false, title: '', message: '' };

  const closeModal = useCallback(() => {
    if (modalConfig.show) {
      setModalConfig({ show: false, title: '', message: '' });
    } else if (showLoadErrorModal) {
      setDismissedError(errorTeam);
    }
  }, [modalConfig.show, showLoadErrorModal, errorTeam]);

  const reloadTeam = useCallback(() => {
    setDismissedError(null);
    loadTeams();
  }, [loadTeams]);

  const filteredTeam = useMemo(() => {
    return (allTeam || []).filter((member) => {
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
    const res = await fetch(TEAM_DATA);
    if (!res.ok) {
      throw new Error(`No se pudo obtener ${TEAM_DATA} (HTTP ${res.status}).`);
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
      message: `¿Aplicar baja lógica (inactivo) al integrante "${targetMember.name}"?`,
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
      message: `¿Restaurar al integrante "${targetMember.name}" a estado activo?`,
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
      message: `¿Eliminar físicamente de Firestore al integrante "${targetMember.name}"? Esta acción es irreversible.`,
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
        message: `¿Ejecutar carga masiva de ${seedList.length} integrante(s) desde team.json hacia Firestore?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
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
  };

  const handleClearTeam = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetMember: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `¿Vaciar por completo la colección "Equipo" en Firestore (${(allTeam || []).length} documento(s))? Esta acción es irreversible.`,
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
        title: '¡ Confirmar Reinicio de Equipo !',
        message: `¿Eliminar la colección "Equipo" y volver a cargar los ${seedList.length} integrante(s) base desde team.json?`,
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
      return;
    }

    if (action === 'restore' && targetMember) {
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
      return;
    }

    if (action === 'hardDelete' && targetMember) {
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
          message: 'La colección Equipo fue reiniciada con los datos de team.json.',
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Reset !',
          message: err.message || 'No se pudo reiniciar la colección Equipo.',
        });
      } finally {
        setBulkBusy(false);
      }
    }
  };

  return {
    filteredTeam,
    totalCount: (allTeam || []).length,
    activeCount: (team || []).length,
    deletedCount: (deletedTeam || []).length,
    loadingTeam,
    errorTeam,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadTeam,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedTeam,
    handleClearTeam,
    handleResetTeam,
    modalConfig: activeModal,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}