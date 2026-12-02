/* ==========================================================================
  Componente EditProductPage.jsx
  Descripción: Página para la edición de productos en Firestore sin mostrar ID.
  Autor: Silvio Jorda
  Fecha: 2026-12-02
========================================================================== */

// Importaciones
import { Container, Card, Form, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { useEditProductPage } from './useEditProductPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

// Estilos
import styles from './EditProductPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function EditProductPage() {
  const {
    targetProduct,
    loadingProducts,
    productData,
    categories,
    loadingCategories,
    errorCategories,
    brands,
    loadingBrands,
    errorBrands,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleRestoreOriginal,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  } = useEditProductPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Editar Producto</h1>

          {loadingProducts ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando datos del producto...</p>
            </div>
          ) : !targetProduct ? (
            <div className="d-flex flex-column gap-3 mt-3">
              <Alert variant="danger" className="mb-0">
                No se encontró el producto solicitado en Firestore.
              </Alert>

              <Button type="button" className="cleanBtn" onClick={handleBack}>
                Volver al Listado
              </Button>
            </div>
          ) : (
            <>
              <p className="subtitle">
                Modificá los datos del producto <strong>{targetProduct.name}</strong>
              </p>

              <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                {/* Nombre del Producto */}
                <Form.Group controlId="name">
                  <Form.Label className="label">Nombre del Producto *</Form.Label>

                  <Form.Control
                    type="text"
                    name="name"
                    autoFocus
                    value={productData.name}
                    onChange={handleChange}
                    placeholder="Ej: Monitor Gamer LG 27 UltraGear"
                    required
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(e, 'Por favor, ingresá el nombre del producto.')
                    }
                    onInput={(e) => e.target.setCustomValidity('')}
                  />
                </Form.Group>

                {/* Marca y Categoría */}
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group controlId="brandId">
                      <Form.Label className="label">Marca *</Form.Label>

                      {loadingBrands ? (
                        <div className="d-flex align-items-center gap-2 py-2">
                          <Spinner animation="border" size="sm" style={{ color: '#8de2d6' }} />
                          <span className="text-muted small">Cargando...</span>
                        </div>
                      ) : errorBrands ? (
                        <Alert variant="danger" className="py-2 mb-0 small">
                          Error: {errorBrands}
                        </Alert>
                      ) : (
                        <Form.Select
                          name="brandId"
                          value={productData.brandId}
                          onChange={handleChange}
                          required
                          disabled={uploading}
                          className="input"
                          onInvalid={(e) =>
                            handleCustomInvalid(e, 'Seleccioná una marca de la lista.')
                          }
                          onInput={(e) => e.target.setCustomValidity('')}
                        >
                          <option value="">Seleccioná una marca...</option>
                          {brands &&
                            brands.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                        </Form.Select>
                      )}
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="categoryId">
                      <Form.Label className="label">Categoría *</Form.Label>

                      {loadingCategories ? (
                        <div className="d-flex align-items-center gap-2 py-2">
                          <Spinner animation="border" size="sm" style={{ color: '#8de2d6' }} />
                          <span className="text-muted small">Cargando...</span>
                        </div>
                      ) : errorCategories ? (
                        <Alert variant="danger" className="py-2 mb-0 small">
                          Error: {errorCategories}
                        </Alert>
                      ) : (
                        <Form.Select
                          name="categoryId"
                          value={productData.categoryId}
                          onChange={handleChange}
                          required
                          disabled={uploading}
                          className="input"
                          onInvalid={(e) =>
                            handleCustomInvalid(e, 'Seleccioná una categoría.')
                          }
                          onInput={(e) => e.target.setCustomValidity('')}
                        >
                          <option value="">Seleccioná una categoría...</option>
                          {categories &&
                            categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                        </Form.Select>
                      )}
                    </Form.Group>
                  </Col>
                </Row>

                {/* Precio, Stock y Estado */}
                <Row className="g-3">
                  <Col sm={4}>
                    <Form.Group controlId="price">
                      <Form.Label className="label">Precio ($) *</Form.Label>

                      <Form.Control
                        type="number"
                        step="0.01"
                        min="0"
                        name="price"
                        value={productData.price}
                        onChange={handleChange}
                        placeholder="Ej: 350000"
                        required
                        disabled={uploading}
                        className="input"
                        onInvalid={(e) =>
                          handleCustomInvalid(e, 'Ingresá el precio del producto.')
                        }
                        onInput={(e) => e.target.setCustomValidity('')}
                      />
                    </Form.Group>
                  </Col>

                  <Col sm={4}>
                    <Form.Group controlId="stock">
                      <Form.Label className="label">Stock Disponible *</Form.Label>

                      <Form.Control
                        type="number"
                        min="0"
                        name="stock"
                        value={productData.stock}
                        onChange={handleChange}
                        placeholder="Ej: 15"
                        required
                        disabled={uploading}
                        className="input"
                        onInvalid={(e) =>
                          handleCustomInvalid(e, 'Ingresá el stock inicial disponible.')
                        }
                        onInput={(e) => e.target.setCustomValidity('')}
                      />
                    </Form.Group>
                  </Col>

                  <Col sm={4}>
                    <Form.Group controlId="active">
                      <Form.Label className="label">Estado *</Form.Label>

                      <Form.Select
                        name="active"
                        value={productData.active ? 'true' : 'false'}
                        onChange={handleChange}
                        disabled={uploading}
                        className="input"
                      >
                        <option value="true">Activo</option>
                        <option value="false">Inactivo</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>

                {/* Previsualización de imagen actual */}
                {productData.image && !imageFile && (
                  <div className="d-flex align-items-center gap-3">
                    <img
                      src={productData.image}
                      alt={productData.name}
                      className={styles.imagePreview}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <span className="small text-secondary">Imagen actual</span>
                  </div>
                )}

                {/* Subida de Imagen por Archivo */}
                <CustomFileInput
                  controlId="archiveImage"
                  label={
                    <>
                      Imagen de Producto{' '}
                      <span className="text-muted fw-normal">(Subida a ImgBB)</span>
                    </>
                  }
                  onChange={handleFileChange}
                />

                {/* O URL directa de Imagen */}
                <Form.Group controlId="image">
                  <Form.Label className="label">O ingresar URL directa de la imagen</Form.Label>

                  <Form.Control
                    type="url"
                    name="image"
                    value={productData.image}
                    onChange={handleChange}
                    placeholder="https://..."
                    disabled={uploading || Boolean(imageFile)}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(e, null, 'Ingresá una URL de imagen válida.')
                    }
                    onInput={(e) => e.target.setCustomValidity('')}
                  />
                </Form.Group>

                {/* Descripción */}
                <Form.Group controlId="description">
                  <Form.Label className="label">Descripción del Producto</Form.Label>

                  <Form.Control
                    as="textarea"
                    rows={3}
                    name="description"
                    value={productData.description}
                    onChange={handleChange}
                    placeholder="Especificaciones técnicas y detalles..."
                    disabled={uploading}
                    className="input"
                  />
                </Form.Group>

                {/* Botonera */}
                <div className="d-flex flex-wrap gap-3 mt-3">
                  <Button
                    type="button"
                    className="cleanBtn"
                    onClick={handleBack}
                    disabled={uploading}
                  >
                    Volver
                  </Button>

                  <Button
                    type="button"
                    className="cleanBtn"
                    onClick={handleRestoreOriginal}
                    disabled={uploading}
                  >
                    <BroomIcon /> Limpiar
                  </Button>

                  <Button type="submit" className="submitBtn" disabled={uploading}>
                    <CheckIcon /> {uploading ? 'Guardando...' : 'Guardar'}
                  </Button>
                </div>
              </Form>
            </>
          )}
        </Card.Body>
      </Card>

      <MessageBtnAccept
        isOpen={modalConfig.show}
        onClose={closeModal}
        title={modalConfig.title}
        message={modalConfig.message}
      />
    </Container>
  );
}