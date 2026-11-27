/* ==========================================================================
  Hook: useUsersPage.js
  Descripción: Encapsula el filtrado, búsqueda, cambio de rol, borrado lógico,
    restauración y borrado físico de usuarios, protegiendo al admin actual.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Hook: useUsersPage.js
  Descripción: Gestiona filtros, búsqueda, alta, edición, cambio de rol,
    borrado lógico, restauración, borrado físico, carga seed y limpieza masiva.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Hook: useUsersPage.js
  Descripción: Gestiona filtros, búsqueda, alta, edición (incluyendo image),
    cambio de rol, borrado lógico, restauración, borrado físico, carga seed y
    limpieza masiva de usuarios.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

import { useState, useMemo } from 'react';
import { useAuth } from '../../context/Authentication/AuthContext';
import { useUsers } from '../../context/Users/UsersContext';
//import seedUsersData from '../../data/users.json';

const EMPTY_FORM = {
  id: '',
  name: '',
  email: '',
  role: 'user',
  image: '',
  active: true,
};

export function useUsersPage() {
  const { user: currentUser } = useAuth();
  const {
    users,
    allUsers,
    deletedUsers,
    loadingUsers,
    errorUsers,
    loadUsers,
    addUser,
    updateUser,
    changeUserRole,
    softDeleteUser,
    restoreUser,
    hardDeleteUser,
    clearUsers,
    loadSeedUsers,
    resetUsers,
  } = useUsers();

  const [statusFilter, setStatusFilter] = useState('active'); // 'all' | 'active' | 'deleted'
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'user'
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState('');

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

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

  const isSelf = (targetUser) => {
    const sameUid = Boolean(currentUser?.uid) && String(targetUser.id) === String(currentUser.uid);
    const sameEmail =
      Boolean(currentUser?.email) &&
      String(targetUser.email || '').toLowerCase() === String(currentUser.email).toLowerCase();
    return sameUid || sameEmail;
  };

  const openCreateForm = () => {
    setEditingUser(null);
    setFormData(EMPTY_FORM);
    setImageFile(null);
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (targetUser) => {
    const isActive = Number(targetUser.deleted) !== 1 && targetUser.active !== false;
    setEditingUser(targetUser);
    setFormData({
      id: targetUser.id || '',
      name: targetUser.name || '',
      email: targetUser.email || '',
      role: targetUser.role === 'admin' ? 'admin' : 'user',
      image: targetUser.image || '',
      active: isActive,
    });
    setImageFile(null);
    setFormError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingUser(null);
    setFormData(EMPTY_FORM);
    setImageFile(null);
    setFormError('');
  };

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
  };

  const handleImageFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
    if (formError) setFormError('');
  };

  const uploadToImgBB = async (file) => {
    const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
    if (!apiKey) {
      throw new Error('La API Key de ImgBB no está definida en el archivo .env');
    }

    const uploadData = new FormData();
    uploadData.append('image', file);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: 'POST',
      body: uploadData,
    });

    const data = await response.json();
    if (!response.ok || !data?.success) {
      throw new Error(data?.error?.message || 'Error al subir la imagen a ImgBB.');
    }

    return data.data?.display_url || data.data?.url || '';
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const trimmedName = String(formData.name || '').trim();
    const normalizedEmail = String(formData.email || '').trim().toLowerCase();
    const normalizedRole = formData.role === 'admin' ? 'admin' : 'user';
    const customUid = String(formData.id || '').trim();
    const isActive = Boolean(formData.active);

    if (!trimmedName) {
      setFormError('Ingresá un nombre para el usuario.');
      return;
    }

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setFormError('Ingresá un correo electrónico válido.');
      return;
    }

    if (editingUser && isSelf(editingUser) && (!isActive || normalizedRole !== editingUser.role)) {
      setFormError('No podés cambiar tu propio rol ni desactivar tu propia cuenta.');
      return;
    }

    try {
      let resolvedImage = String(formData.image || '').trim();

      if (imageFile) {
        setUploadingImage(true);
        resolvedImage = await uploadToImgBB(imageFile);
        setUploadingImage(false);
      }

      if (editingUser) {
        setProcessingId(editingUser.id);
        await updateUser(editingUser.id, {
          name: trimmedName,
          email: normalizedEmail,
          role: normalizedRole,
          image: resolvedImage,
          active: isActive,
          deleted: isActive ? 0 : 1,
        });
        closeForm();
        setModalConfig({
          show: true,
          title: '¡ Usuario Actualizado !',
          message: `Los datos de ${normalizedEmail} se guardaron en Firestore.`,
        });
      } else {
        setBulkBusy(true);
        await addUser({
          ...(customUid ? { id: customUid } : {}),
          name: trimmedName,
          email: normalizedEmail,
          role: normalizedRole,
          image: resolvedImage,
          active: isActive,
          deleted: isActive ? 0 : 1,
          cart: [],
          favorites: [],
          coupons: [],
        });
        closeForm();
        setModalConfig({
          show: true,
          title: '¡ Usuario Creado !',
          message: `Se creó el perfil de ${normalizedEmail} en Firestore. Recordá crear o verificar también su acceso en Firebase Authentication si iniciará sesión.`,
        });
      }
    } catch (err) {
      setUploadingImage(false);
      setFormError(err.message || 'No se pudo guardar el usuario.');
    } finally {
      setProcessingId(null);
      setBulkBusy(false);
    }
  };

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
        message: `El usuario ${targetUser.email} ahora tiene rol "${nextRole}".`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo actualizar el rol del usuario.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSoftDelete = async (targetUser) => {
    if (isSelf(targetUser)) return;

    const confirmed = window.confirm(
      `¿Aplicar BAJA LÓGICA (active = false, deleted = 1) al usuario "${targetUser.name || targetUser.email}"?\n\nEl usuario quedará inhabilitado para iniciar sesión, pero sus datos permanecerán en Firestore y podrá ser restaurado.`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetUser.id);
      await softDeleteUser(targetUser.id);
      setModalConfig({
        show: true,
        title: '¡ Baja Lógica Aplicada !',
        message: `El usuario ${targetUser.email} fue marcado como inactivo (active = false, deleted = 1) y bloqueado.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo aplicar la baja lógica.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestore = async (targetUser) => {
    const confirmed = window.confirm(
      `¿Restaurar al usuario "${targetUser.name || targetUser.email}" (active = true, deleted = 0)?`
    );
    if (!confirmed) return;

    try {
      setProcessingId(targetUser.id);
      await restoreUser(targetUser.id);
      setModalConfig({
        show: true,
        title: '¡ Usuario Restaurado !',
        message: `El usuario ${targetUser.email} volvió a estado activo (active = true, deleted = 0).`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: err.message || 'No se pudo restaurar el usuario.',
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
        message: `El documento de ${targetUser.email} fue eliminado de Firestore. Recordá eliminarlo también en Firebase Authentication si querés revocar sus credenciales de acceso.`,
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
  };

  const handleSeedUsers = async () => {
    const confirmed = window.confirm(
      `¿Ejecutar CARGA MASIVA (seed) de ${seedUsersData.length} usuario(s) desde users.json hacia Firestore?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const count = await loadSeedUsers(seedUsersData);
      setModalConfig({
        show: true,
        title: '¡ Carga Seed Completada !',
        message: `Se cargaron ${count} usuario(s) en la colección users de Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Carga Seed !',
        message: err.message || 'No se pudo completar la carga seed de usuarios.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleClearUsers = async () => {
    const confirmed = window.confirm(
      `ADVERTENCIA: ¿Vaciar por completo la colección "users" en Firestore (${allUsers.length} documento(s))?\n\nEsta acción eliminará todos los documentos de usuarios de Firestore.`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      const deletedCount = await clearUsers();
      setModalConfig({
        show: true,
        title: '¡ Colección Limpiada !',
        message: `Se eliminaron ${deletedCount} documento(s) de la colección users en Firestore.`,
      });
    } catch (err) {
      setModalConfig({
        show: true,
        title: '¡ Error en Limpieza !',
        message: err.message || 'No se pudo limpiar la colección users.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleResetUsers = async () => {
    const confirmed = window.confirm(
      `¿Limpiar la colección "users" y volver a cargar los ${seedUsersData.length} usuario(s) base desde users.json?`
    );
    if (!confirmed) return;

    try {
      setBulkBusy(true);
      await resetUsers(seedUsersData);
      setModalConfig({
        show: true,
        title: '¡ Reset de Usuarios Completado !',
        message: `La colección users fue reiniciada con los datos de users.json.`,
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
    uploadingImage,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    isSelf,
    reloadUsers: loadUsers,
    showForm,
    editingUser,
    formData,
    imageFile,
    formError,
    openCreateForm,
    openEditForm,
    closeForm,
    handleFormChange,
    handleImageFileChange,
    handleSaveUser,
    handleToggleRole,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedUsers,
    handleClearUsers,
    handleResetUsers,
    modalConfig,
    closeModal,
  };
}