/* ==========================================================================
  Componente CategoriesPage.jsx
  Descripción: Vista de listado y administración de categorías con React
    Bootstrap, paleta TechStore y modales MsgBtnAccept / MsgBtnAcceptCancel.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner } from 'react-bootstrap';
import { useCategoriesPage, formatCategoryDeletedDate } from './useCategoriesPage';
import { MsgBtnAccept } from '../../../pages/MsgBtnAccept/MsgBtnAccept';
import { MsgBtnAcceptCancel } from '../../../pages/MsgBtnAcceptCancel/MsgBtnAcceptCancel';

// Estilos
import styles from './CategoriesPage.module.css';
import '../../../styles/Inputs/Inputs.css';

export function CategoriesPage() {
  const {
    filteredCategories,
    totalCount,
    activeCount,
    deletedCount,
    loadingCategories,
    errorCategories,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCategories,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCategories,
    handleClearCategories,
    handleResetCategories,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  } = useCategoriesPage();

  return (
    <Container fluid="lg" className="py-5">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Categorías</h1>
          <p className={styles.subtitle}>
            Altas, Bajas, Modificaciones, Listado de Categorías
          </p>

          {/* Barra superior de creación y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              as={Link}
              to="/add-category"
              state={{ fromAdmin: true }}
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Agregar Categoría
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedCategories}
              >
                Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetCategories}
              >
                Eliminar y Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearCategories}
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
                  onClick={reloadCategories}
                  title="Recargar"
                  disabled={loadingCategories || bulkBusy}
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingCategories ? (
            <div className="text-center py-5">
              <Spinner animation="border" className={styles.spinner} role="status" />
              <p className="mt-3 text-secondary">Cargando categorías desde Firestore...</p>
            </div>
          ) : errorCategories ? (
            <div className="text-center py-5 text-secondary">
              No se pudieron cargar las categorías desde Firestore. Podés reintentar con el botón ↻.
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              No se encontraron categorías que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <Table responsive hover variant="dark" className={styles.table}>
                <thead>
                  <tr>
                    <th>Categoría</th>
                    <th>Slug</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((cat) => {
                    const isDeleted = Number(cat.deleted) === 1 || cat.active === false;
                    const isBusy = processingId === cat.id || bulkBusy;
                    const deletedDateLabel = isDeleted
                      ? formatCategoryDeletedDate(cat.deletedAt)
                      : '';

                    return (
                      <tr key={cat.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {cat.image && (
                              <img
                                src={cat.image}
                                alt={cat.name}
                                className={styles.thumb}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div className={`fw-bold ${styles.accentText}`}>{cat.name}</div>
                          </div>
                        </td>

                        <td className="small">
                          <code className={styles.slugText}>{cat.slug || '—'}</code>
                        </td>

                        <td className={`small text-secondary ${styles.descriptionCell}`}>
                          {cat.description || <span className="fst-italic">Sin descripción</span>}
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
                              to={`/edit-category/${cat.id}`}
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
                                onClick={() => handleSoftDelete(cat)}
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
                                  onClick={() => handleRestore(cat)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(cat)}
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