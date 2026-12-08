/* ==========================================================================
  Componente BrandsPage.jsx
  Descripción: Vista de listado y administración de marcas con React Bootstrap,
    paleta TechStore y modales MsgBtnAccept / MsgBtnAcceptCancel.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner } from 'react-bootstrap';
import { useBrandsPage, formatBrandDeletedDate } from './useBrandsPage';
import { MsgBtnAccept } from '../../../pages/MsgBtnAccept/MsgBtnAccept';
import { MsgBtnAcceptCancel } from '../../../pages/MsgBtnAcceptCancel/MsgBtnAcceptCancel';

// Estilos
import styles from './BrandsPage.module.css';
import '../../../styles/Inputs/Inputs.css';

export function BrandsPage() {
  const {
    filteredBrands,
    totalCount,
    activeCount,
    deletedCount,
    loadingBrands,
    errorBrands,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadBrands,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedBrands,
    handleClearBrands,
    handleResetBrands,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  } = useBrandsPage();

  return (
    <Container fluid="lg" className="py-5">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Marcas</h1>

          <p className={styles.subtitle}>
            Altas, Bajas, Modificaciones, Listado de Marcas
          </p>

          {/* Barra superior de creación y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              as={Link}
              to="/add-brand"
              state={{ fromAdmin: true }}
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Agregar Marca
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedBrands}
              >
                Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetBrands}
              >
                Eliminar y Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearBrands}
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
                  placeholder="Buscar por nombre, slug o descripción..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadBrands}
                  title="Recargar"
                  disabled={loadingBrands || bulkBusy}
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingBrands ? (
            <div className="text-center py-5">
              <Spinner animation="border" className={styles.spinner} role="status" />
              <p className="mt-3 text-secondary">Cargando marcas desde Firestore...</p>
            </div>
          ) : errorBrands ? (
            <div className="text-center py-5 text-secondary">
              No se pudieron cargar las marcas desde Firestore. Podés reintentar con el botón ↻.
            </div>
          ) : filteredBrands.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              No se encontraron marcas que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <Table responsive hover variant="dark" className={styles.table}>
                <thead>
                  <tr>
                    <th>Marca</th>
                    <th>Slug</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBrands.map((b) => {
                    const isDeleted = Number(b.deleted) === 1 || b.active === false;
                    const isBusy = processingId === b.id || bulkBusy;
                    const deletedDateLabel = isDeleted ? formatBrandDeletedDate(b.deletedAt) : '';

                    return (
                      <tr key={b.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {b.image && (
                              <img
                                src={b.image}
                                alt={b.name}
                                className={styles.thumb}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div className={`fw-bold ${styles.accentText}`}>{b.name}</div>
                          </div>
                        </td>

                        <td className="small">
                          <code className={styles.slugText}>{b.slug || '—'}</code>
                        </td>

                        <td className={`small text-secondary ${styles.descriptionCell}`}>
                          {b.description || <span className="fst-italic">Sin descripción</span>}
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
                              to={`/edit-brand/${b.id}`}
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
                                onClick={() => handleSoftDelete(b)}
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
                                  onClick={() => handleRestore(b)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(b)}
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