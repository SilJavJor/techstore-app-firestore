/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios con React Bootstrap,
    paleta TechStore y modales MsgBtnAccept / MsgBtnAcceptCancel.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner } from 'react-bootstrap';
import { useUsersPage, formatUserDeletedDate } from './useUsersPage';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';
import { MsgBtnAcceptCancel } from '../../MsgBtnAcceptCancel/MsgBtnAcceptCancel';

// Estilos
import styles from './UsersPage.module.css';
import '../../../styles/Inputs/Inputs.css';

export function UsersPage() {
  const {
    filteredUsers,
    totalCount,
    activeCount,
    deletedCount,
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
    reloadUsers,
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
  } = useUsersPage();

  return (
    <Container fluid="lg" className="py-5">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Usuarios</h1>

          <p className={styles.subtitle}>
            Altas, Bajas, Modificaciones, Listado de Usuarios
          </p>

          {/* Acciones de alta y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              as={Link}
              to="/add-user"
              state={{ fromAdmin: true }}
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Nuevo Usuario
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedUsers}
              >
                Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetUsers}
              >
                Eliminar y Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearUsers}
              >
                Eliminar Todo
              </Button>
            </div>
          </div>

          {/* Barra de filtros y estados */}
          <div className={`${styles.filterBar} mb-4`}>
            <Row className="g-3 align-items-center">
              <Col lg={5} className="d-flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  className={statusFilter === 'active' ? styles.tabBtnActive : styles.tabBtn}
                  onClick={() => setStatusFilter('active')}
                >
                  Activos ({activeCount})
                </Button>

                <Button
                  type="button"
                  size="sm"
                  className={statusFilter === 'deleted' ? styles.tabBtnActive : styles.tabBtn}
                  onClick={() => setStatusFilter('deleted')}
                >
                  Inactivos ({deletedCount})
                </Button>

                <Button
                  type="button"
                  size="sm"
                  className={statusFilter === 'all' ? styles.tabBtnActive : styles.tabBtn}
                  onClick={() => setStatusFilter('all')}
                >
                  Todos ({totalCount})
                </Button>
              </Col>

              <Col sm={6} lg={3}>
                <Form.Select
                  size="sm"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="input"
                  aria-label="Filtrar por rol"
                >
                  <option value="all">Todos los roles</option>
                  <option value="admin">Solo Administradores</option>
                  <option value="user">Solo Usuarios</option>
                </Form.Select>
              </Col>

              <Col sm={6} lg={4} className="d-flex gap-2">
                <Form.Control
                  size="sm"
                  type="search"
                  placeholder="Buscar por nombre o email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadUsers}
                  title="Recargar"
                  disabled={loadingUsers || bulkBusy}
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingUsers ? (
            <div className="text-center py-5">
              <Spinner animation="border" className={styles.spinner} role="status" />
              <p className="mt-3 text-secondary">Cargando usuarios desde Firestore...</p>
            </div>
          ) : errorUsers ? (
            <div className="text-center py-5 text-secondary">
              No se pudieron cargar los usuarios desde Firestore. Podés reintentar con el botón ↻.
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              No se encontraron usuarios que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <Table responsive hover variant="dark" className={styles.table}>
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th className="text-center">Carrito / Favs</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const isDeleted = Number(u.deleted) === 1 || u.active === false;
                    const selfAccount = isSelf(u);
                    const isBusy = processingId === u.id || bulkBusy;
                    const deletedDateLabel = isDeleted
                      ? formatUserDeletedDate(u.deletedAt)
                      : '';

                    return (
                      <tr key={u.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {u.image && (
                              <img
                                src={u.image}
                                alt={u.name || u.email}
                                className={styles.avatar}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div>
                              <div className="fw-semibold">
                                {u.name || 'Sin nombre'}{' '}
                                {selfAccount && (
                                  <Badge bg="info" text="dark" className="ms-1">
                                    Tu cuenta
                                  </Badge>
                                )}
                              </div>
                              <div className="small text-secondary">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td>
                          {u.role === 'admin' ? (
                            <Badge bg="warning" text="dark">
                              Admin
                            </Badge>
                          ) : (
                            <Badge bg="secondary">User</Badge>
                          )}
                        </td>

                        <td>
                          {isDeleted ? (
                            <div>
                              <Badge bg="danger">Inactivo</Badge>
                              {deletedDateLabel && (
                                <div className={`small text-secondary mt-1 ${styles.deletedDate}`}>
                                  {deletedDateLabel}
                                </div>
                              )}
                            </div>
                          ) : (
                            <Badge bg="success">Activo</Badge>
                          )}
                        </td>

                        <td className="text-center small text-secondary">
                          {Array.isArray(u.cart) ? u.cart.length : 0} /{' '}
                          {Array.isArray(u.favorites) ? u.favorites.length : 0}
                        </td>

                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex flex-nowrap justify-content-end align-items-center gap-1">
                            <Button
                              as={Link}
                              to={`/edit-user/${u.id}`}
                              size="sm"
                              variant="outline-light"
                              className={`${styles.actionBtn} text-nowrap`}
                              disabled={isBusy}
                            >
                              Editar
                            </Button>

                            {!isDeleted ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-info"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={selfAccount || isBusy}
                                  onClick={() => handleToggleRole(u)}
                                  title={
                                    selfAccount
                                      ? 'No podés modificar tu propio rol'
                                      : 'Alternar rol'
                                  }
                                >
                                  {u.role === 'admin' ? 'Pasar a User' : 'Hacer Admin'}
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-warning"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={selfAccount || isBusy}
                                  onClick={() => handleSoftDelete(u)}
                                  title={
                                    selfAccount
                                      ? 'No podés darte de baja a vos mismo'
                                      : 'Dar de baja lógica'
                                  }
                                >
                                  Baja Lógica
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-success"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleRestore(u)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={selfAccount || isBusy}
                                  onClick={() => handleHardDelete(u)}
                                >
                                  Borrado Físico
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      <MsgBtnAcceptCancel
        isOpen={confirmModal.show}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmAction}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
      />

      <MsgBtnAccept
        isOpen={modalConfig.show}
        onClose={closeModal}
        title={modalConfig.title}
        message={modalConfig.message}
      />
    </Container>
  );
}