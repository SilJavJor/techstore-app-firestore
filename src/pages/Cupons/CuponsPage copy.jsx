/* ==========================================================================
  Componente CuponsPage.jsx
  Descripción: Vista de listado y administración de cupones con botones
    Agregar, Editar y Eliminar al lado de cada ítem.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { useCuponsPage } from './useCuponsPage';
import { MessageBtnAccept } from '../Modal/MessageBtnAccept/MessageBtnAccept';

import styles from './CuponsPage.module.css';
import '../../styles/Inputs/Inputs.css';

export function CuponsPage() {
  const {
    filteredCupons,
    totalCount,
    activeCount,
    deletedCount,
    loadingCupons,
    errorCupons,
    bulkBusy,
    uploadingImage,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    processingId,
    reloadCupons,
    showForm,
    editingCupon,
    formData,
    imageFile,
    formError,
    openCreateForm,
    openEditForm,
    closeForm,
    handleFormChange,
    handleImageFileChange,
    handleSaveCupon,
    handleSoftDelete,
    handleRestore,
    handleHardDelete,
    handleSeedCupons,
    handleClearCupons,
    handleResetCupons,
    modalConfig,
    closeModal,
  } = useCuponsPage();

  const isExpired = (expiration) => {
    if (!expiration) return false;
    const today = new Date().toISOString().slice(0, 10);
    return String(expiration) < today;
  };

  return (
    <Container fluid="lg" className="py-5">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Administración de Cupones</h1>
          <p className={styles.subtitle}>
            Listado, alta, edición, vencimientos, bajas lógicas (<code>active = false</code> /{' '}
            <code>deleted = 1</code>) y bajas físicas en Firestore
          </p>

          {/* Barra superior de creación y mantenimiento masivo */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <Button
              size="sm"
              className={styles.tabBtnActive}
              disabled={bulkBusy || uploadingImage}
              onClick={showForm && !editingCupon ? closeForm : () => openCreateForm()}
            >
              {showForm && !editingCupon ? 'Cerrar formulario' : '+ Agregar Cupón'}
            </Button>

            <div className="d-flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline-success"
                className={styles.actionBtn}
                disabled={bulkBusy || uploadingImage}
                onClick={handleSeedCupons}
              >
                Cargar Seed
              </Button>

              <Button
                size="sm"
                variant="outline-info"
                className={styles.actionBtn}
                disabled={bulkBusy || uploadingImage}
                onClick={handleResetCupons}
              >
                Limpiar y Cargar Seed
              </Button>

              <Button
                size="sm"
                variant="outline-danger"
                className={styles.actionBtn}
                disabled={bulkBusy || uploadingImage || totalCount === 0}
                onClick={handleClearCupons}
              >
                Limpiar Todo
              </Button>
            </div>
          </div>

          {/* Formulario inline de creación / edición */}
          {showForm && (
            <div className={`${styles.filterBar} mb-4`}>
              <h2 className="h6 mb-3" style={{ color: '#8de2d6' }}>
                {editingCupon
                  ? `Editar Cupón (${editingCupon.identifier})`
                  : 'Agregar Nuevo Cupón en Firestore'}
              </h2>

              {formError && (
                <Alert variant="danger" className="py-2 small">
                  {formError}
                </Alert>
              )}

              <Form onSubmit={handleSaveCupon}>
                <Row className="g-3 align-items-end">
                  <Col md={4}>
                    <Form.Label className="small text-secondary">Identificador *</Form.Label>
                    <Form.Control
                      size="sm"
                      type="text"
                      placeholder="Ej: BIENVENIDA10"
                      value={formData.identifier}
                      onChange={(e) => handleFormChange('identifier', e.target.value)}
                      className="input"
                    />
                  </Col>

                  <Col md={4}>
                    <Form.Label className="small text-secondary">
                      Vencimiento (<code>expiration</code>)
                    </Form.Label>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={formData.expiration || ''}
                      onChange={(e) => handleFormChange('expiration', e.target.value)}
                      className="input"
                    />
                  </Col>

                  <Col md={4}>
                    <Form.Label className="small text-secondary">Estado</Form.Label>
                    <Form.Select
                      size="sm"
                      value={formData.active ? 'true' : 'false'}
                      onChange={(e) => handleFormChange('active', e.target.value === 'true')}
                      className="input"
                    >
                      <option value="true">Activo (true / 0)</option>
                      <option value="false">Inactivo (false / 1)</option>
                    </Form.Select>
                  </Col>

                  <Col md={6}>
                    <Form.Label className="small text-secondary">
                      Imagen del Cupón (Subida a ImgBB)
                    </Form.Label>
                    <Form.Control
                      size="sm"
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="input"
                    />
                  </Col>

                  <Col md={6}>
                    <Form.Label className="small text-secondary">
                      URL directa de imagen (<code>image</code>)
                    </Form.Label>
                    <Form.Control
                      size="sm"
                      type="url"
                      placeholder="https://..."
                      value={formData.image}
                      onChange={(e) => handleFormChange('image', e.target.value)}
                      className="input"
                      disabled={Boolean(imageFile)}
                    />
                  </Col>

                  <Col md={12}>
                    <Form.Label className="small text-secondary">Descripción</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      placeholder="Detalle o condiciones del cupón..."
                      value={formData.description}
                      onChange={(e) => handleFormChange('description', e.target.value)}
                      className="input"
                    />
                  </Col>

                  <Col md={12} className="d-flex justify-content-end gap-2">
                    <Button
                      size="sm"
                      type="submit"
                      className={styles.tabBtnActive}
                      disabled={bulkBusy || uploadingImage || Boolean(processingId)}
                    >
                      {uploadingImage
                        ? 'Subiendo imagen...'
                        : editingCupon
                        ? 'Guardar Cambios'
                        : 'Guardar Cupón'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      type="button"
                      onClick={closeForm}
                    >
                      Cancelar
                    </Button>
                  </Col>
                </Row>
              </Form>
            </div>
          )}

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
                  Papelera ({deletedCount})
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
                  placeholder="Buscar por identificador, descripción o ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                />

                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={reloadCupons}
                  title="Recargar desde Firestore"
                >
                  ↻
                </Button>
              </Col>
            </Row>
          </div>

          {loadingCupons ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando cupones desde Firestore...</p>
            </div>
          ) : errorCupons ? (
            <Alert variant="danger">Error al cargar cupones: {errorCupons}</Alert>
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
                    const isBusy = processingId === c.id || bulkBusy || uploadingImage;

                    return (
                      <tr key={c.id} className={isDeleted ? styles.deletedRow : ''}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {c.image && (
                              <img
                                src={c.image}
                                alt={c.identifier}
                                className={styles.thumb}
                              />
                            )}
                            <div>
                              <div className="fw-bold" style={{ color: '#8de2d6' }}>
                                {c.identifier}
                              </div>
                              <div className={styles.idText}>ID: {c.id}</div>
                            </div>
                          </div>
                        </td>

                        <td className="small text-secondary">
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
                              <Badge bg="danger">Inactivo (false / 1)</Badge>
                              {c.deletedAt && (
                                <div className="small text-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                                  {new Date(c.deletedAt).toLocaleDateString('es-AR')}
                                </div>
                              )}
                            </div>
                          ) : (
                            <Badge bg="success">Activo (true / 0)</Badge>
                          )}
                        </td>

                        <td className="text-end">
                          <div className="d-inline-flex flex-wrap justify-content-end gap-2">
                            <Button
                              size="sm"
                              variant="outline-success"
                              className={styles.actionBtn}
                              disabled={isBusy}
                              onClick={() => openCreateForm(c)}
                              title="Agregar nuevo cupón tomando este como base"
                            >
                              Agregar
                            </Button>

                            <Button
                              size="sm"
                              variant="outline-light"
                              className={styles.actionBtn}
                              disabled={isBusy}
                              onClick={() => openEditForm(c)}
                            >
                              Editar
                            </Button>

                            {!isDeleted ? (
                              <Button
                                size="sm"
                                variant="outline-warning"
                                className={styles.actionBtn}
                                disabled={isBusy}
                                onClick={() => handleSoftDelete(c)}
                                title="Dar de baja lógica (active = false, deleted = 1)"
                              >
                                Eliminar
                              </Button>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline-info"
                                  className={styles.actionBtn}
                                  disabled={isBusy}
                                  onClick={() => handleRestore(c)}
                                >
                                  Restaurar
                                </Button>

                                <Button
                                  size="sm"
                                  variant="danger"
                                  className={styles.actionBtn}
                                  disabled={isBusy}
                                  onClick={() => handleHardDelete(c)}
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