/* ==========================================================================
  Componente AddCategoryPage.jsx
  Descripción: Página para el alta de Categorías en Firestore con subida a ImgBB
    y Bootstrap 5.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Container, Card, Form, Row, Col, Button } from 'react-bootstrap';
import { useAddCategoryPage } from './useAddCategoryPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/Broom/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/Check/CheckIcon';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';

// Estilos
import styles from './AddCategoryPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function AddCategoryPage() {
  const {
    formData,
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
  } = useAddCategoryPage();

  const previewSrc = imagePreviewUrl || formData.image;

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Alta de Categorías</h1>

          <p className="subtitle">
            Ingresá los detalles para registrar y organizar las categorías de productos
          </p>

          <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            <Form.Group controlId="name">
              <Form.Label className="label">Nombre de la categoría *</Form.Label>

              <Form.Control
                type="text"
                name="name"
                autoFocus
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej: Placas de Video, Periféricos, Almacenamiento..."
                required
                disabled={uploading}
                className="input"
                onInvalid={(e) =>
                  handleCustomInvalid(e, 'Por favor, ingresá el nombre de la categoría.')
                }
              />
            </Form.Group>

            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="slug">
                  <Form.Label className="label">Identificador URL (Slug) *</Form.Label>

                  <Form.Control
                    type="text"
                    name="slug"
                    value={formData.slug}
                    onChange={handleChange}
                    placeholder="Ej: placas-de-video, perifericos..."
                    required
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) => handleCustomInvalid(e, 'Ingresá un slug válido.')}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="active">
                  <Form.Label className="label">Estado *</Form.Label>

                  <Form.Select
                    name="active"
                    value={formData.active ? 'true' : 'false'}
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
                  alt={formData.name || 'Vista previa'}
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
                  Imagen Representativa{' '}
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
                value={formData.image}
                onChange={handleChange}
                placeholder="https://... o ../../images/categoria.webp"
                disabled={uploading || Boolean(imageFile)}
                className="input"
              />
            </Form.Group>

            <Form.Group controlId="description">
              <Form.Label className="label">Descripción</Form.Label>

              <Form.Control
                as="textarea"
                rows={3}
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Resumen o detalles de la categoría..."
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