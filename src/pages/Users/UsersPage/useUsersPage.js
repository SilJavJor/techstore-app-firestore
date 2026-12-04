/* ==========================================================================
  Hook: useUsersPage.js
  Descripción: Gestiona filtros, búsqueda, cambio de rol, borrado lógico,
    restauración, borrado físico, carga seed y limpieza masiva de usuarios.
    El alta y edición se delegan a AddUserPage y EditUserPage.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';

// Contextos
import { useAuth } from '../../../context/Authentication/AuthContext';
import { useUsers } from '../../../context/Users/UsersContext';

// Archivo local
const USERS_DATA = '/data/users/users.json';

const INITIAL_CONFIRM_MODAL = {
  show: false,
  action: null,
  targetUser: null,
  nextRole: null,
  seedList: null,
  title: '',
  message: '',
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
};

export function useUsersPage() {
  const { user: currentUser } = useAuth();

  const { users, allUsers, deletedUsers, loadingUsers, errorUsers, loadUsers, changeUserRole,
    softDeleteUser, restoreUser, hardDeleteUser, clearUsers, loadSeedUsers, resetUsers,
  } = useUsers();

  const [statusFilter, setStatusFilter] = useState('active'); // 'all' | 'active' | 'deleted'

  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'user'

  const [searchTerm, setSearchTerm] = useState('');

  const [processingId, setProcessingId] = useState(null);

  const [bulkBusy, setBulkBusy] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      const isDeleted = Number(u.deleted) === 1 || u.active === false;

      if (statusFilter === 'active' && isDeleted) return false;

      if (statusFilter === 'deleted' && !isDeleted) return false;

      if (roleFilter !== 'all' && (u.role || 'user') !== roleFilter) return false;

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();

        const matchesName = (u.name || '').toLowerCase().includes(q);

        const matchesEmail = (u.email || '').toLowerCase().includes(q);

        const matchesId = (u.id || '').toLowerCase().includes(q);

        if (!matchesName && !matchesEmail && !matchesId) return false;
      }

      return true;
    });
  }, [allUsers, statusFilter, roleFilter, searchTerm]);

  const fetchSeedData = async () => {
    const res = await fetch(USERS_DATA);

    if (!res.ok) {
      throw new Error(`No se pudo obtener ${USERS_DATA} (HTTP ${res.status}).`);
    }
    const data = await res.json();

    return Array.isArray(data) ? data : [];
  };

  const isSelf = (targetUser) => {
    const sameUid = Boolean(currentUser?.uid) && String(targetUser.id) === String(currentUser.uid);

    const sameEmail =
      Boolean(currentUser?.email) &&
      String(targetUser.email || '').toLowerCase() === String(currentUser.email).toLowerCase();

      return sameUid || sameEmail;
  };

  const handleToggleRole = (targetUser) => {
    if (isSelf(targetUser)) return;

    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';

    const roleLabel = nextRole === 'admin' ? 'Administrador' : 'Usuario estándar';

    setConfirmModal({
      show: true,
      action: 'toggleRole',
      targetUser,
      nextRole,
      seedList: null,
      title: '¡ Confirmar Cambio de Rol !',
      message: `¿ Confirmás cambiar el rol de "${targetUser.name || targetUser.email}" a ${roleLabel}?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSoftDelete = (targetUser) => {
    if (isSelf(targetUser)) return;

    setConfirmModal({
      show: true,
      action: 'softDelete',
      targetUser,
      nextRole: null,
      seedList: null,
      title: '¡ Confirmar Baja Lógica !',
      message: `¿ Aplicar BAJA LÓGICA al usuario "${targetUser.name || targetUser.email}" ?\n\nEl usuario quedará inhabilitado para iniciar sesión, pero sus datos permanecerán y podrá ser restaurado.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleRestore = (targetUser) => {
    setConfirmModal({
      show: true,
      action: 'restore',
      targetUser,
      nextRole: null,
      seedList: null,
      title: '¡ Confirmar Restauración !',
      message: `¿ Restaurar al usuario "${targetUser.name || targetUser.email}" ?`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleHardDelete = (targetUser) => {
    if (isSelf(targetUser)) return;

    setConfirmModal({
      show: true,
      action: 'hardDelete',
      targetUser,
      nextRole: null,
      seedList: null,
      title: '¡ Advertencia: Borrado Físisco !',
      message: `ADVERTENCIA: ¿Ejecutar BORRADO FÍSICO definitivo del documento de "${targetUser.name || targetUser.email}" ?\n\nEsta acción es irreversible y eliminará su perfil, carrito y favoritos de la base de datos.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleSeedUsers = async () => {
    try {
      setBulkBusy(true);

      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'seed',
        targetUser: null,
        nextRole: null,
        seedList,
        title: '¡ Confirmar Carga Masiva !',
        message: `¿Ejecutar CARGA MASIVA ${seedList.length} Usuario(s) desde users.json ?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en la Carga !',
        message: err.message || 'No se pudo completar la carga de Usuarios.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleClearUsers = () => {
    setConfirmModal({
      show: true,
      action: 'clear',
      targetUser: null,
      nextRole: null,
      seedList: null,
      title: '¡ Advertencia: Eliminar Colección !',
      message: `ADVERTENCIA: ¿ Vaciar por completo la colección "Usuarios" (${allUsers.length} documento(s)) ?\n\nEsta acción eliminará todos los documentos de Usuarios.`,
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
    });
  };

  const handleResetUsers = async () => {
    try {
      setBulkBusy(true);

      const seedList = await fetchSeedData();

      setConfirmModal({
        show: true,
        action: 'reset',
        targetUser: null,
        nextRole: null,
        seedList,
        title: '¡ Confirmar Reinicoío de Usuarios !',
        message: `¿ Eliminar la colección "Usuarios" y volver a cargar los ${seedList.length} Usuario(s) base users.json?`,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Reinicar !',
        message: err.message || 'No se pudo reiniciar la colección Usuarios.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const closeConfirmModal = () => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  };

  const handleConfirmAction = async () => {
    const { action, targetUser, nextRole, seedList } = confirmModal;

    closeConfirmModal();

    if (!action) return;

    if (action === 'toggleRole' && targetUser && nextRole) {
      try {
        setProcessingId(targetUser.id);
        await changeUserRole(targetUser.id, nextRole);
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo actualizar el rol del usuario.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'softDelete' && targetUser) {
      try {
        setProcessingId(targetUser.id);

        await softDeleteUser(targetUser.id);
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo aplicar la baja lógica.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'restore' && targetUser) {
      try {
        setProcessingId(targetUser.id);

        await restoreUser(targetUser.id);
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo restaurar el usuario.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'hardDelete' && targetUser) {
      try {
        setProcessingId(targetUser.id);

        await hardDeleteUser(targetUser.id);

        setModalConfig({
          show: true,
          title: '¡ Registro Eliminado Físicamente !',
          message: `El documento de ${targetUser.email} fue eliminado. Recordá eliminarlo también en Firebase Authentication si querés revocar sus credenciales de acceso.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error !',
          message: err.message || 'No se pudo eliminar físicamente el documento.',
        });
      } finally {
        setProcessingId(null);
      }
      return;
    }

    if (action === 'seed' && Array.isArray(seedList)) {
      try {

        setBulkBusy(true);

        const count = await loadSeedUsers(seedList);

        setModalConfig({
          show: true,
          title: '¡ Carga Completada !',
          message: `Se cargaron ${count} usuario(s) en la colección Usuarios.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en la Carga !',
          message: err.message || 'No se pudo completar la carga de Usuarios.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'clear') {
      try {
        setBulkBusy(true);

        const count = await clearUsers();

        setModalConfig({
          show: true,
          title: '¡ Colección Eliminada !',
          message: `Se eliminaron ${count} documento(s) de la colección Usuarios.`,
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Eliminación !',
          message: err.message || 'No se pudo eliminar la colección Usuarios.',
        });
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (action === 'reset' && Array.isArray(seedList)) {
      try {
        setBulkBusy(true);

        await resetUsers(seedList);

        setModalConfig({
          show: true,
          title: '¡ Reset de Usuarios Completado !',
          message: 'La colección users fue reiniciada con los datos de users.json.',
        });
      } catch (err) {
        setModalConfig({
          show: true,
          title: '¡ Error en Reset !',
          message: err.message || 'No se pudo reiniciar la colección users.',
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
    filteredUsers,
    totalCount: allUsers.length,
    activeCount: users.length,
    deletedCount: deletedUsers.length,
    loadingUsers,
    errorUsers,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    isSelf,
    reloadUsers: loadUsers,
    handleToggleRole,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedUsers,
    handleClearUsers,
    handleResetUsers,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  };
}