/* ==========================================================================
  Componente EditCuponPage.jsx
  Descripción: Página para la edición de cupones en Firestore sin mostrar ID.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { Container, Card, Form, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { useEditCuponPage } from './useEditCuponPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

import styles from './EditCuponPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function EditCuponPage() {
  const {
    targetCupon,
    loadingCupons,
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
  } = useEditCuponPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Editar Cupón</h1>

          {loadingCupons ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando datos del cupón...</p>
            </div>
          ) : !targetCupon ? (
            <div className="d-flex flex-column gap-3 mt-3">
              <Alert variant="danger" className="mb-0">
                No se encontró el cupón solicitado en Firestore.
              </Alert>

              <Button type="button" className="cleanBtn" onClick={handleBack}>
                Volver al Listado
              </Button>
            </div>
          ) : (
            <>
              <p className="subtitle">
                Modificá los datos del cupón <strong>{targetCupon.identifier}</strong>
              </p>

              <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                <Form.Group controlId="identifier">
                  <Form.Label className="label">Identificador del Cupón *</Form.Label>

                  <Form.Control
                    type="text"
                    name="identifier"
                    autoFocus
                    value={formData.identifier}
                    onChange={handleChange}
                    placeholder="Ej: BIENVENIDA10, GAMER15..."
                    required
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(e, 'Por favor, ingresá el identificador del cupón.')
                    }
                    onInput={(e) => e.target.setCustomValidity('')}
                  />
                </Form.Group>

                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group controlId="expiration">
                      <Form.Label className="label">
                        Vencimiento <span className="text-muted fw-normal">(Opcional)</span>
                      </Form.Label>

                      <Form.Control
                        type="date"
                        name="expiration"
                        value={formData.expiration}
                        onChange={handleChange}
                        disabled={uploading}
                        className="input"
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
                      alt={formData.identifier}
                      className={styles.imagePreview}
                    />
                    <span className="small text-secondary">Imagen actual</span>
                  </div>
                )}

                <CustomFileInput
                  controlId="archiveImage"
                  label={
                    <>
                      Imagen o Banner del Cupón{' '}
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
                    placeholder="Condiciones, porcentaje de descuento o alcance del cupón..."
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