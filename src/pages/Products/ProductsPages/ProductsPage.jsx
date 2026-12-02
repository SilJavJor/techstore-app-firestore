/* ==========================================================================
  Componente ProductsPage.jsx
  Descripción: Vista de listado y administración de productos. El botón superior
    "+ Agregar Producto" navega a AddProductPage (/add-product) y "Editar"
    navega a EditProductPage (/edit-product/:id), sin mostrar IDs en la
    grilla y manteniendo los botones de acción en una sola línea.
  Autor: Silvio Jorda
  Fecha: 2026-12-01
========================================================================== */

import { Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { useProductsPage } from './useProductsPage';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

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
  } = useProductsPage();

  return (
    <Container fluid="lg" className="py-5">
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
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy}
            >
              + Agregar Producto
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleSeedProducts}
              >
                Cargar Todo
              </Button>

              <Button
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy}
                onClick={handleResetProducts}
              >
                Limpiar y Cargar Todo
              </Button>

              <Button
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
                  placeholder="Buscar por nombre, marca, categoría o descripción..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadProducts}
                  title="Recargar desde Firestore"
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingProducts ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando productos...</p>
            </div>
          ) : errorProducts ? (
            <Alert variant="danger">Error al cargar productos: {errorProducts}</Alert>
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
                    <th>Marca</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th className="text-center">Stock</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const isDeleted = Number(p.deleted) === 1 || p.active === false;
                    const isBusy = processingId === p.id || bulkBusy;
                    const brandName = getBrandLabel(p);
                    const categoryName = getCategoryLabel(p);

                    return (
                      <tr key={p.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {p.image && (
                              <img
                                src={p.image}
                                alt={p.name}
                                className={styles.thumb}
                              />
                            )}
                            <div>
                              <div className="fw-bold" style={{ color: '#8de2d6' }}>
                                {p.name}
                              </div>
                              {p.description && (
                                <div
                                  className="small text-secondary text-truncate"
                                  style={{ maxWidth: '260px', fontSize: '0.78rem' }}
                                  title={p.description}
                                >
                                  {p.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="small">
                          <div>
                            {brandName ? (
                              <span className="text-light fw-semibold">{brandName}</span>
                            ) : (
                              <span className="text-secondary fst-italic">Sin marca</span>
                            )}
                          </div>
                          <div className="text-secondary" style={{ fontSize: '0.78rem' }}>
                            {categoryName || <span className="fst-italic">Sin categoría</span>}
                          </div>
                        </td>

                        <td className="small fw-bold" style={{ color: '#8de2d6' }}>
                          ${Number(p.price || 0).toLocaleString('es-AR')}
                        </td>

                        <td className="text-center small">
                          <Badge bg={Number(p.stock) > 0 ? 'secondary' : 'danger'}>
                            {Number(p.stock || 0)}
                          </Badge>
                        </td>

                        <td>
                          {isDeleted ? (
                            <div>
                              <Badge bg="danger">Inactivo</Badge>
                              {p.deletedAt && (
                                <div className="small text-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                                  {new Date(p.deletedAt).toLocaleDateString('es-AR')}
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
                                  size="sm"
                                  variant="outline-info"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleRestore(p)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  size="sm"
                                  variant="danger"
                                  className={`${styles.actionBtn} text-nowrap`}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(p)}
                                >
                                  Eliminar Definitivo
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