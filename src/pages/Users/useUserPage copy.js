/* ==========================================================================
  Hook: useUsersPage.js
  Descripción: Encapsula el filtrado, búsqueda, cambio de rol, borrado lógico,
    restauración y borrado físico de usuarios, protegiendo al admin actual.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

import { useState, useMemo } from 'react';
import { useAuth } from '../../context/Authentication/AuthContext';
import { useUsers } from '../../context/Users/UsersContext';

export function useUsersPage() {
  const { user: currentUser } = useAuth();
  const {
    allUsers,
    activeUsers,
    deletedUsers,
    loadingUsers,
    errorUsers,
    reloadUsers,
    changeUserRole,
    softDeleteUser,
    restoreUser,
    hardDeleteUser
  } = useUsers();

  const [statusFilter, setStatusFilter] = useState('active'); // 'all' | 'active' | 'deleted'
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'user'
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: ''
  });

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      const isDeleted = Number(u.deleted) === 1;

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

  const isSelf = (targetUser) => String(targetUser.id) === String(currentUser?.uid);

  const handleToggleRole = async (targetUser) => {
    if (isSelf(targetUser)) return;

    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    const roleLabel = nextRole === 'admin' ? 'Administrador' : 'Usuario estándar';

    const confirmed = window.confirm(
      `¿Confirmás cambiar el rol de "${targetUser.name || targetUser.email}" a ${roleLabel}?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetUser.id);
      await changeUserRole(targetUser.id, nextRole);
      setModalConfig({
        show: true,
        title: '¡ Rol Actualizado !',
        message: `El usuario ${targetUser.email} ahora tiene rol "${nextRole}".`
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo actualizar el rol del usuario.'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSoftDelete = async (targetUser) => {
    if (isSelf(targetUser)) return;

    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (deleted = 1) al usuario "${targetUser.name || targetUser.email}"?\n\nEl usuario quedará inhabilitado para iniciar sesión, pero sus datos permanecerán en Firestore y podrá ser restaurado.`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetUser.id);
      await softDeleteUser(targetUser.id);
      setModalConfig({
        show: true,
        title: '¡ Baja Lógica Aplicada !',
        message: `El usuario ${targetUser.email} fue marcado como eliminado (deleted = 1) y bloqueado.`
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo aplicar la baja lógica.'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestore = async (targetUser) => {
    const confirmed = window.confirm(
      `¿Restaurar al usuario "${targetUser.name || targetUser.email}" (deleted = 0)?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetUser.id);
      await restoreUser(targetUser.id);
      setModalConfig({
        show: true,
        title: '¡ Usuario Restaurado !',
        message: `El usuario ${targetUser.email} volvió a estado activo (deleted = 0).`
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo restaurar el usuario.'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleHardDelete = async (targetUser) => {
    if (isSelf(targetUser)) return;

    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Ejecutar BORRADO FÍSICO definitivo del documento de "${targetUser.name || targetUser.email}" en Firestore?\n\nEsta acción es irreversible y eliminará su perfil, carrito y favoritos de la base de datos.`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetUser.id);
      await hardDeleteUser(targetUser.id);
      setModalConfig({
        show: true,
        title: '¡ Registro Eliminado Físicamente !',
        message: `El documento de ${targetUser.email} fue eliminado de Firestore. Recordá eliminarlo también en Firebase Authentication si querés revocar sus credenciales de acceso.`
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo eliminar físicamente el documento.'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const closeModal = () => {
    setModalConfig({ show: false, title: '', message: '' });
  };

  return {
    filteredUsers,
    totalCount: allUsers.length,
    activeCount: activeUsers.length,
    deletedCount: deletedUsers.length,
    loadingUsers,
    errorUsers,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    isSelf,
    reloadUsers,
    handleToggleRole,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    modalConfig,
    closeModal
  };
}