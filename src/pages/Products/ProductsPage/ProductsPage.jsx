/* ==========================================================================
  Componente ProductsPage.jsx
  Descripción: Vista de listado y administración de productos con React
    Bootstrap, paleta TechStore y modales MsgBtnAccept / MsgBtnAcceptCancel.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner } from 'react-bootstrap';
import { useProductsPage, formatProductDeletedDate } from './useProductsPage';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';
import { MsgBtnAcceptCancel } from '../../MsgBtnAcceptCancel/MsgBtnAcceptCancel';

// Estilos
import styles from './ProductsPage.module.css';
import '../../../styles/Inputs/Inputs.css';

export function ProductsPage() {
  const {
    filteredProducts,
    totalCount,
    activeCount,
    deletedCount,
    loadingProducts,
    errorProducts,
    bulkBusy,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadProducts,
    getBrandLabel,
    getCategoryLabel,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedProducts,
    handleClearProducts,
    handleResetProducts,
    modalConfig,
    closeModal,
    confirmModal,
    closeConfirmModal,
    handleConfirmAction,
  } = useProductsPage();

  return (
    <Container fluid className="py-5 px-3 px-xl-4">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Productos</h1>

          <p className={styles.subtitle}>
            Altas, Bajas, Modificaciones, Listado de Productos
          </p>

          {/* Barra superior de creación y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              as={Link}
              to="/add-product"
              state={{ fromAdmin: true }}
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Agregar Producto
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedProducts}
              >
                Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetProducts}
              >
                Limpiar y Cargar Todo
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || totalCount === 0}
                onClick={handleClearProducts}
              >
                Limpiar Todo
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
                  placeholder="Buscar por nombre, marca, categoría o descripción..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadProducts}
                  title="Recargar"
                  disabled={loadingProducts || bulkBusy}
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingProducts ? (
            <div className="text-center py-5">
              <Spinner animation="border" className={styles.spinner} role="status" />
              <p className="mt-3 text-secondary">Cargando productos desde Firestore...</p>
            </div>
          ) : errorProducts ? (
            <div className="text-center py-5 text-secondary">
              No se pudieron cargar los productos desde Firestore. Podés reintentar con el botón ↻.
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              No se encontraron productos que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <Table responsive hover variant="dark" className={styles.table}>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="text-nowrap">Marca</th>
                    <th className="text-nowrap">Categoría</th>
                    <th className="text-nowrap">Precio</th>
                    <th className="text-center text-nowrap">Stock</th>
                    <th className="text-nowrap">Estado</th>
                    <th className="text-end text-nowrap">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const isDeleted = Number(p.deleted) === 1 || p.active === false;
                    const isBusy = processingId === p.id || bulkBusy;
                    const brandName = getBrandLabel(p);
                    const categoryName = getCategoryLabel(p);
                    const deletedDateLabel = isDeleted
                      ? formatProductDeletedDate(p.deletedAt)
                      : '';

                    return (
                      <tr key={p.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {p.image && (
                              <img
                                src={p.image}
                                alt={p.name}
                                className={styles.thumb}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div className={styles.productTextCol}>
                              <div className="d-flex align-items-center gap-2">
                                <span
                                  className={`fw-bold text-truncate ${styles.accentText}`}
                                  title={p.name}
                                >
                                  {p.name}
                                </span>
                                {Boolean(p.oferta) && (
                                  <Badge bg="info" text="dark">
                                    Oferta
                                  </Badge>
                                )}
                              </div>
                              {p.description && (
                                <div
                                  className={`small text-secondary text-truncate ${styles.productDesc}`}
                                  title={p.description}
                                >
                                  {p.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="small text-nowrap">
                          {brandName ? (
                            <span className="text-light fw-semibold">{brandName}</span>
                          ) : (
                            <span className="text-secondary fst-italic">Sin marca</span>
                          )}
                        </td>

                        <td className="small text-nowrap">
                          {categoryName ? (
                            <span className="text-secondary">{categoryName}</span>
                          ) : (
                            <span className="text-secondary fst-italic">Sin categoría</span>
                          )}
                        </td>

                        <td className={`small fw-bold text-nowrap ${styles.accentText}`}>
                          ${Number(p.price || 0).toLocaleString('es-AR')}
                        </td>

                        <td className="text-center small text-nowrap">
                          <Badge bg={Number(p.stock) > 0 ? 'secondary' : 'danger'}>
                            {Number(p.stock || 0)}
                          </Badge>
                        </td>

                        <td className="text-nowrap">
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
                              to={`/edit-product/${p.id}`}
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
                                onClick={() => handleSoftDelete(p)}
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
                                  onClick={() => handleRestore(p)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(p)}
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