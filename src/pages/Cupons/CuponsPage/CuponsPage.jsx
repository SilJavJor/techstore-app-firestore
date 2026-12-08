/* ==========================================================================
  Componente CuponsPage.jsx
  Descripción: Vista de listado y administración de cupones con React Bootstrap,
    paleta TechStore y modales MsgBtnAccept / MsgBtnAcceptCancel.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner } from 'react-bootstrap';
import { useCuponsPage, formatCuponDeletedDate } from './useCuponsPage';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';
import { MsgBtnAcceptCancel } from '../../MsgBtnAcceptCancel/MsgBtnAcceptCancel';

// Estilos
import styles from './CuponsPage.module.css';
import '../../../styles/Inputs/Inputs.css';

export function CuponsPage() {
  const {
    filteredCupons,
    totalCount,
    activeCount,
    deletedCount,
    loadingCupons,
    errorCupons,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCupons,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCupons,
    handleClearCupons,
    handleResetCupons,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  } = useCuponsPage();

  const isExpired = (expiration) => {
    if (!expiration) return false;
    const today = new Date().toISOString().slice(0, 10);
    return String(expiration).slice(0, 10) < today;
  };

  return (
    <Container fluid="lg" className="py-5">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Cupones</h1>
          <p className={styles.subtitle}>
            Altas, Bajas, Modificaciones, Listado de Cupones
          </p>

          {/* Barra superior de creación y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              as={Link}
              to="/add-cupon"
              state={{ fromAdmin: true }}
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Agregar Cupón
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedCupons}
              >
                Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetCupons}
              >
                Eliminar y Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearCupons}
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

              <Col lg={6} className="d-flex gap-2">
                <Form.Control
                  size="sm"
                  type="search"
                  placeholder="Buscar por identificador o descripción..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadCupons}
                  title="Recargar"
                  disabled={loadingCupons || bulkBusy}
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingCupons ? (
            <div className="text-center py-5">
              <Spinner animation="border" className={styles.spinner} role="status" />
              <p className="mt-3 text-secondary">Cargando cupones desde Firestore...</p>
            </div>
          ) : errorCupons ? (
            <div className="text-center py-5 text-secondary">
              No se pudieron cargar los cupones desde Firestore. Podés reintentar con el botón ↻.
            </div>
          ) : filteredCupons.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              No se encontraron cupones que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <Table responsive hover variant="dark" className={styles.table}>
                <thead>
                  <tr>
                    <th>Cupón</th>
                    <th>Descripción</th>
                    <th>Vencimiento</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCupons.map((c) => {
                    const isDeleted = Number(c.deleted) === 1 || c.active === false;
                    const expired = isExpired(c.expiration);
                    const isBusy = processingId === c.id || bulkBusy;
                    const deletedDateLabel = isDeleted ? formatCuponDeletedDate(c.deletedAt) : '';

                    return (
                      <tr key={c.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {c.image && (
                              <img
                                src={c.image}
                                alt={c.identifier}
                                className={styles.thumb}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div className={`fw-bold ${styles.accentText}`}>{c.identifier}</div>
                          </div>
                        </td>

                        <td className={`small text-secondary ${styles.descriptionCell}`}>
                          {c.description || <span className="fst-italic">Sin descripción</span>}
                        </td>

                        <td className="small">
                          {c.expiration ? (
                            <Badge bg={expired ? 'danger' : 'info'} text={expired ? 'light' : 'dark'}>
                              {c.expiration} {expired ? '(Vencido)' : ''}
                            </Badge>
                          ) : (
                            <span className="text-secondary">Sin vencimiento</span>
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

                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex flex-nowrap justify-content-end align-items-center gap-1">
                            <Button
                              as={Link}
                              to={`/edit-cupon/${c.id}`}
                              size="sm"
                              variant="outline-light"
                              className={`${styles.actionBtn} text-nowrap`}
                              disabled={isBusy}
                            >
                              Editar
                            </Button>

                            {!isDeleted ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-warning"
                                className={`${styles.actionBtn} text-nowrap`}
                                disabled={isBusy}
                                onClick={() => handleSoftDelete(c)}
                                title="Dar de baja lógica"
                              >
                                Eliminar
                              </Button>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-info"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleRestore(c)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(c)}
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