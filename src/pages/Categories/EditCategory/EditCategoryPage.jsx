/* ==========================================================================
  Componente EditCategoryPage.jsx
  Descripción: Página para la edición de categorías en Firestore sin mostrar ID.
  Autor: Silvio Jorda
  Fecha: 2026-11-30
========================================================================== */

// Importaciones
import { Container, Card, Form, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { useEditCategoryPage } from './useEditCategoryPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

// Estilos
import styles from './EditCategoryPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function EditCategoryPage() {
  const {
    targetCategory,
    loadingCategories,
    formData,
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
  } = useEditCategoryPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Editar Categoría</h1>

          {loadingCategories ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando datos de la categoría...</p>
            </div>
          ) : !targetCategory ? (
            <div className="d-flex flex-column gap-3 mt-3">
              <Alert variant="danger" className="mb-0">
                No se encontró la categoría solicitada en Firestore.
              </Alert>

              <Button type="button" className="cleanBtn" onClick={handleBack}>
                Volver al Listado
              </Button>
            </div>
          ) : (
            <>
              <p className="subtitle">
                Modificá los datos de la categoría <strong>{targetCategory.name}</strong>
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
                    onInput={(e) => e.target.setCustomValidity('')}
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
                        onInput={(e) => e.target.setCustomValidity('')}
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

                {formData.image && !imageFile && (
                  <div className="d-flex align-items-center gap-3">
                    <img
                      src={formData.image}
                      alt={formData.name}
                      className={styles.imagePreview}
                    />
                    <span className="small text-secondary">Imagen actual</span>
                  </div>
                )}

                <CustomFileInput
                  controlId="archiveImage"
                  label={
                    <>
                      Imagen Representativa{' '}
                      <span className="text-muted fw-normal">(Subida a ImgBB)</span>
                    </>
                  }
                  onChange={handleFileChange}
                />

                <Form.Group controlId="image">
                  <Form.Label className="label">O ingresar URL directa de la imagen</Form.Label>

                  <Form.Control
                    type="url"
                    name="image"
                    value={formData.image}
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