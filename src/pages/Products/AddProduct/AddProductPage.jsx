/* ==========================================================================
  Componente AddProductPage.jsx
  Descripción: Página para el alta de productos en Firestore. Obtiene
    dinámicamente las marcas y categorías registradas y sube imágenes a ImgBB.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Container, Card, Form, Row, Col, Button, Spinner } from 'react-bootstrap';
import { useAddProductPage } from './useAddProductPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/Broom/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/Check/CheckIcon';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';

// Estilos
import styles from './AddProductPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function AddProductPage() {
  const {
    productData,
    categories,
    loadingCategories,
    errorCategories,
    brands,
    loadingBrands,
    errorBrands,
    imageFile,
    imagePreviewUrl,
    uploading,
    showBackButton,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleReset,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  } = useAddProductPage();

  const previewSrc = imagePreviewUrl || productData.image;

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Alta de Productos</h1>

          <p className="subtitle">
            Completá la información básica para incorporar el artículo al catálogo
          </p>

          <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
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
              />
            </Form.Group>

            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="brandId">
                  <Form.Label className="label">Marca *</Form.Label>

                  {loadingBrands ? (
                    <div className="d-flex align-items-center gap-2 py-2">
                      <Spinner animation="border" size="sm" className={styles.spinner} />
                      <span className="text-secondary small">Cargando...</span>
                    </div>
                  ) : errorBrands ? (
                    <div className="text-danger small py-2">
                      Error al cargar marcas: {errorBrands}
                    </div>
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
                      <Spinner animation="border" size="sm" className={styles.spinner} />
                      <span className="text-secondary small">Cargando...</span>
                    </div>
                  ) : errorCategories ? (
                    <div className="text-danger small py-2">
                      Error al cargar categorías: {errorCategories}
                    </div>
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

            <Row className="g-3">
              <Col sm={6} md={3}>
                <Form.Group controlId="price">
                  <Form.Label className="label">Precio ($) *</Form.Label>

                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0.01"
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
                  />
                </Form.Group>
              </Col>

              <Col sm={6} md={3}>
                <Form.Group controlId="stock">
                  <Form.Label className="label">Stock *</Form.Label>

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
                  />
                </Form.Group>
              </Col>

              <Col sm={6} md={3}>
                <Form.Group controlId="oferta">
                  <Form.Label className="label">En Oferta *</Form.Label>

                  <Form.Select
                    name="oferta"
                    value={productData.oferta ? 'true' : 'false'}
                    onChange={handleChange}
                    disabled={uploading}
                    className="input"
                  >
                    <option value="false">No</option>
                    <option value="true">Sí</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col sm={6} md={3}>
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

            {previewSrc && (
              <div className="d-flex align-items-center gap-3">
                <img
                  src={previewSrc}
                  alt={productData.name || 'Vista previa'}
                  className={styles.imagePreview}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span className="small text-secondary">
                  {imagePreviewUrl ? 'Imagen seleccionada para subir' : 'Vista previa de imagen'}
                </span>
              </div>
            )}

            <CustomFileInput
              controlId="archiveImage"
              label={
                <>
                  Imagen de Producto{' '}
                  <span className="text-secondary fw-normal">(Subida a ImgBB)</span>
                </>
              }
              onChange={handleFileChange}
            />

            <Form.Group controlId="image">
              <Form.Label className="label">O ingresar URL / ruta local de la imagen</Form.Label>

              <Form.Control
                type="text"
                name="image"
                value={productData.image}
                onChange={handleChange}
                placeholder="https://... o ../../images/producto.webp"
                disabled={uploading || Boolean(imageFile)}
                className="input"
              />
            </Form.Group>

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

            <div className="d-flex flex-wrap gap-3 mt-3">
              {showBackButton && (
                <Button
                  type="button"
                  className="cleanBtn"
                  onClick={handleBack}
                  disabled={uploading}
                >
                  Volver
                </Button>
              )}

              <Button
                type="button"
                className="cleanBtn"
                onClick={handleReset}
                disabled={uploading}
              >
                <BroomIcon /> Limpiar
              </Button>

              <Button type="submit" className="submitBtn" disabled={uploading}>
                <CheckIcon /> {uploading ? 'Guardando...' : 'Guardar'}
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>

      <MsgBtnAccept
        isOpen={modalConfig.show}
        onClose={closeModal}
        title={modalConfig.title}
        message={modalConfig.message}
      />
    </Container>
  );
}