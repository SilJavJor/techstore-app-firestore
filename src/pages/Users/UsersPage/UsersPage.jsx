/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios para aplicar borrado lógico
    (deleted = 1), restauración (deleted = 0), borrado físico y gestión de roles.
  Autor: Silvio Jorda
  Fecha: 2026-11-23
========================================================================== */

/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios con CRUD completo,
    borrado lógico (active = false, deleted = 1), restauración, borrado físico,
    seed y limpieza masiva.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios con CRUD completo,
    borrado lógico (active = false, deleted = 1), restauración, borrado físico,
    seed y limpieza masiva.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios con CRUD completo (incluyendo
    campo image), borrado lógico (active = false, deleted = 1), restauración,
    borrado físico, seed y limpieza masiva.
  Autor: Silvio Jorda
  Fecha: 2026-11-25
========================================================================== */

/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios. El alta y la edición
    redirigen a AddUserPage (/add-user) y EditUserPage (/edit-user/:id).
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

/* ==========================================================================
  Componente EditUserPage.jsx
  Descripción: Página para la edición de usuarios en Firestore sin mostrar
    el campo ID / UID de Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

/* ==========================================================================
  Componente UsersPage.jsx
  Descripción: Vista de administración de usuarios. El alta y la edición
    redirigen a AddUserPage (/add-user) y EditUserPage (/edit-user/:id), sin
    mostrar IDs / UIDs en la grilla.
  Autor: Silvio Jorda
  Fecha: 2026-11-27
========================================================================== */

import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { useUsersPage } from './useUsersPage';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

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
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Nuevo Usuario
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedUsers}
              >
                Cargar Seed
              </Button>

              <Button
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetUsers}
              >
                Limpiar y Cargar Seed
              </Button>

              <Button
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearUsers}
              >
                Limpiar Todo
              </Button>
            </div>
          </div>

          {/* Barra de filtros y estados */}
          <div className={`${styles.filterBar} mb-4`}>
            <Row className="g-3 align-items-center">
              <Col lg={5} className="d-flex flex-wrap gap-2">
                <Button
                  size="sm"
                  className={statusFilter === 'active' ? styles.tabBtnActive : styles.tabBtn}
                  onClick={() => setStatusFilter('active')}
                >
                  Activos ({activeCount})
                </Button>

                <Button
                  size="sm"
                  className={statusFilter === 'deleted' ? styles.tabBtnActive : styles.tabBtn}
                  onClick={() => setStatusFilter('deleted')}
                >
                  Inactivos ({deletedCount})
                </Button>

                <Button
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
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadUsers}
                  title="Recargar desde Firestore"
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingUsers ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando usuarios desde Firestore...</p>
            </div>
          ) : errorUsers ? (
            <Alert variant="danger">Error al cargar usuarios: {errorUsers}</Alert>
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

                    return (
                      <tr key={u.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {u.image && (
                              <img
                                src={u.image}
                                alt={u.name || u.email}
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  border: '1px solid #3c3c3c',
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
                              {u.deletedAt && (
                                <div className="small text-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                                  {new Date(u.deletedAt).toLocaleDateString('es-AR')}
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

                        <td className="text-end">
                          <div className="d-inline-flex flex-wrap justify-content-end gap-2">
                            <Button
                              as={Link}
                              to={`/edit-user/${u.id}`}
                              size="sm"
                              variant="outline-light"
                              className={styles.actionBtn}
                              disabled={isBusy}
                            >
                              Editar
                            </Button>

                            {!isDeleted ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline-info"
                                  className={styles.actionBtn}
                                  disabled={selfAccount || isBusy}
                                  onClick={() => handleToggleRole(u)}
                                  title={selfAccount ? 'No podés modificar tu propio rol' : 'Alternar rol'}
                                >
                                  {u.role === 'admin' ? 'Pasar a User' : 'Hacer Admin'}
                                </Button>

                                <Button
                                  size="sm"
                                  variant="outline-warning"
                                  className={styles.actionBtn}
                                  disabled={selfAccount || isBusy}
                                  onClick={() => handleSoftDelete(u)}
                                  title={selfAccount ? 'No podés darte de baja a vos mismo' : 'Marcar active = false, deleted = 1'}
                                >
                                  Baja Lógica
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline-success"
                                  className={styles.actionBtn}
                                  disabled={isBusy}
                                  onClick={() => handleRestore(u)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  size="sm"
                                  variant="danger"
                                  className={styles.actionBtn}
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

      <MessageBtnAccept
        isOpen={modalConfig.show}
        onClose={closeModal}
        title={modalConfig.title}
        message={modalConfig.message}
        confirmText="Aceptar"
        showCancel={false}
      />
    </Container>
  );
}