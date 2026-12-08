/* ==========================================================================
  Componente AddUserPage.jsx
  Descripción: Página para el alta de usuarios en Firestore con subida de
    avatar a ImgBB y Bootstrap 5.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Container, Card, Form, Row, Col, Button } from 'react-bootstrap';
import { useAddUserPage } from './useAddUserPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/Broom/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/Check/CheckIcon';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';

// Estilos
import styles from './AddUserPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function AddUserPage() {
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
  } = useAddUserPage();

  const previewSrc = imagePreviewUrl || formData.image;

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Alta de Usuarios</h1>

          <p className="subtitle">
            Completá los datos para registrar un nuevo perfil de usuario en Firestore
          </p>

          <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            {/* Nombre y Email */}
            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="name">
                  <Form.Label className="label">Nombre *</Form.Label>

                  <Form.Control
                    type="text"
                    name="name"
                    autoFocus
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Nombre y apellido"
                    required
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) => handleCustomInvalid(e, 'Ingresá el nombre y apellido.')}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="email">
                  <Form.Label className="label">Email *</Form.Label>

                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="usuario@techstore.com"
                    required
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(
                        e,
                        'Ingresá el correo electrónico.',
                        'Ingresá un correo electrónico válido.'
                      )
                    }
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* Rol y Estado */}
            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="role">
                  <Form.Label className="label">Rol *</Form.Label>

                  <Form.Select
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    disabled={uploading}
                    className="input"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </Form.Select>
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

            {/* UID opcional */}
            <Form.Group controlId="id">
              <Form.Label className="label">
                UID de Firebase Auth{' '}
                <span className="text-secondary fw-normal">
                  (Opcional; si lo dejás vacío se genera ID automático)
                </span>
              </Form.Label>

              <Form.Control
                type="text"
                name="id"
                value={formData.id}
                onChange={handleChange}
                placeholder="Ej: UID de Authentication o vacío"
                disabled={uploading}
                className="input"
              />
            </Form.Group>

            {/* Vista previa del Avatar */}
            {previewSrc && (
              <div className="d-flex align-items-center gap-3">
                <img
                  src={previewSrc}
                  alt={formData.name || 'Vista previa'}
                  className={styles.avatarPreview}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span className="small text-secondary">
                  {imagePreviewUrl ? 'Avatar seleccionado para subir' : 'Vista previa de avatar'}
                </span>
              </div>
            )}

            {/* Subida de Imagen / Avatar */}
            <CustomFileInput
              controlId="archiveImage"
              label={
                <>
                  Imagen / Avatar{' '}
                  <span className="text-secondary fw-normal">(Subida a ImgBB)</span>
                </>
              }
              onChange={handleFileChange}
            />

            {/* URL o ruta local de Imagen */}
            <Form.Group controlId="image">
              <Form.Label className="label">O ingresar URL / ruta local de la imagen</Form.Label>

              <Form.Control
                type="text"
                name="image"
                value={formData.image}
                onChange={handleChange}
                placeholder="https://... o ../../images/avatar.webp"
                disabled={uploading || Boolean(imageFile)}
                className="input"
              />
            </Form.Group>

            {/* Botones de Acción */}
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