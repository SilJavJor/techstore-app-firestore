/* ==========================================================================
  Componente TeamsPage.jsx
  Descripción: Vista de listado y administración de integrantes del equipo
    (estilo CuponsPage), sin mostrar IDs en la grilla y manteniendo los
    botones de acción en una sola línea.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { useTeamsPage } from './useTeamsPage';
import { MsgBtnAccept } from '../../Modal/Message/MsgBtnAccept/MsgBtnAccept';
import { MsgBtnAcceptCancel } from '../../Modal/Message/MsgBtnAcceptCancel/MsgBtnAcceptCancel';

// Estilos
import styles from './TeamsPage.module.css';
import '../../../styles/Inputs/Inputs.css';

export function TeamsPage() {
  const {
    filteredTeam,
    totalCount,
    activeCount,
    deletedCount,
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
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  } = useTeamsPage();

  return (
    <Container fluid="lg" className="py-5">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Integrantes</h1>
          <p className={styles.subtitle}>
            Altas, Bajas, Modificaciones, Listado del Equipo en Firestore
          </p>

          {/* Barra superior de creación y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              as={Link}
              to="/add-team"
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Nuevo Integrante
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedTeam}
              >
                Cargar Todo
              </Button>

              <Button
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetTeam}
              >
                Elimninar y Cargar Todo
              </Button>

              <Button
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearTeam}
              >
                Eliminar Todo
              </Button>
            </div>
          </div>

          {/* Barra de filtros y búsqueda */}
          <div className={`${styles.filterBar} mb-4`}>
            <Row className="g-3 align-items-center">
              <Col lg={6} className="d-flex flex-wrap gap-2">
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

              <Col lg={6} className="d-flex gap-2">
                <Form.Control
                  size="sm"
                  type="search"
                  placeholder="Buscar por nombre, puesto o correo..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadTeam}
                  title="Recargar"
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingTeam ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando integrantes desde Firestore...</p>
            </div>
          ) : errorTeam ? (
            <Alert variant="danger">Error al cargar integrantes: {errorTeam}</Alert>
          ) : filteredTeam.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              No se encontraron integrantes que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <Table responsive hover variant="dark" className={styles.table}>
                <thead>
                  <tr>
                    <th>Integrante</th>
                    <th>Puesto / Rol</th>
                    <th>Redes</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeam.map((member) => {
                    const isDeleted = Number(member.deleted) === 1 || member.active === false;

                    const isBusy = processingId === member.id || bulkBusy;

                    return (
                      <tr key={member.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {member.image && (
                              <img
                                src={member.image}
                                alt={member.name}
                                className={styles.avatar}
                              />
                            )}
                            <div>
                              <div className="fw-bold" style={{ color: '#8de2d6' }}>
                                {member.name}
                              </div>
                              <div className="small text-secondary">{member.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="small text-light">
                          <div>{member.role || <span className="fst-italic text-secondary">Sin rol</span>}</div>
                          {member.bio && (
                            <div
                              className="small text-secondary text-truncate"
                              style={{ maxWidth: '240px', fontSize: '0.78rem' }}
                              title={member.bio}
                            >
                              {member.bio}
                            </div>
                          )}
                        </td>

                        <td className="small">
                          <div className="d-flex flex-wrap gap-1">
                            {member.linkedin && (
                              <a
                                href={member.linkedin}
                                target="_blank"
                                rel="noreferrer"
                                className={styles.socialBadge}
                              >
                                LinkedIn
                              </a>
                            )}
                            {member.github && (
                              <a
                                href={member.github}
                                target="_blank"
                                rel="noreferrer"
                                className={styles.socialBadge}
                              >
                                GitHub
                              </a>
                            )}
                            {!member.linkedin && !member.github && (
                              <span className="text-secondary fst-italic">Sin redes</span>
                            )}
                          </div>
                        </td>

                        <td>
                          {isDeleted ? (
                            <div>
                              <Badge bg="danger">Inactivo</Badge>
                              {member.deletedAt && (
                                <div className="small text-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                                  {new Date(member.deletedAt).toLocaleDateString('es-AR')}
                                </div>
                              )}
                            </div>
                          ) : (
                            <Badge bg="success">Activo</Badge>
                          )}
                        </td>

                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex flex-nowrap justify-content-end align-items-center gap-1">
                            <Button
                              as={Link}
                              to={`/edit-team/${member.id}`}
                              size="sm"
                              variant="outline-light"
                              className={`${styles.actionBtn} text-nowrap`}
                              disabled={isBusy}
                            >
                              Editar
                            </Button>

                            {!isDeleted ? (
                              <Button
                                size="sm"
                                variant="outline-warning"
                                className={`${styles.actionBtn} text-nowrap`}
                                disabled={isBusy}
                                onClick={() => handleSoftDelete(member)}
                                title="Dar de baja lógica"
                              >
                                Eliminar
                              </Button>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline-info"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleRestore(member)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(member)}
                                >
                                  Eliminación Definitiva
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