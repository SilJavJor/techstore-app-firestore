/* ==========================================================================
  Componente AddTeamPage.jsx
  Descripción: Página para el alta de un nuevo integrante del equipo en
    Firestore con subida de foto a ImgBB y Bootstrap 5.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { Container, Card, Form, Row, Col, Button } from 'react-bootstrap';
import { useAddTeamPage } from './useAddTeamPage';
import { BroomIcon } from '../../../components/UI/Icons/Broom/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/Check/CheckIcon';
import { MsgBtnAccept } from '../../MsgBtnAccept/MsgBtnAccept';

// Estilos
import styles from './AddTeamPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function AddTeamPage() {
  const {
    formData,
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
  } = useAddTeamPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Alta de Integrante</h1>

          <p className="subtitle">
            Ingresá los datos del nuevo integrante para mostrar su perfil en la sección Nosotros
          </p>

          <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            <Form.Group controlId="name">
              <Form.Label className="label">Nombre Completo *</Form.Label>
              <Form.Control
                type="text"
                name="name"
                autoFocus
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej: Laura Giménez"
                required
                disabled={uploading}
                className="input"
                onInvalid={(e) =>
                  handleCustomInvalid(e, 'Por favor, ingresá el nombre completo del integrante.')
                }
              />
            </Form.Group>

            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="role">
                  <Form.Label className="label">Puesto / Rol *</Form.Label>
                  <Form.Control
                    type="text"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    placeholder="Ej: Desarrolladora Frontend React"
                    required
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(e, 'Por favor, ingresá el puesto o rol del integrante.')
                    }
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

            <Form.Group controlId="email">
              <Form.Label className="label">Correo Electrónico *</Form.Label>
              <Form.Control
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Ej: laura.gimenez@techstore.com"
                required
                disabled={uploading}
                className="input"
                onInvalid={(e) =>
                  handleCustomInvalid(
                    e,
                    'Por favor, ingresá un correo electrónico.',
                    'Por favor, ingresá un correo electrónico válido.'
                  )
                }
              />
            </Form.Group>

            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="linkedin">
                  <Form.Label className="label">
                    Perfil de LinkedIn <span className="text-secondary fw-normal">(Opcional)</span>
                  </Form.Label>
                  <Form.Control
                    type="url"
                    name="linkedin"
                    value={formData.linkedin}
                    onChange={handleChange}
                    placeholder="Ej: https://linkedin.com/in/..."
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(e, null, 'Por favor, ingresá una URL válida de LinkedIn.')
                    }
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="github">
                  <Form.Label className="label">
                    Perfil de GitHub <span className="text-secondary fw-normal">(Opcional)</span>
                  </Form.Label>
                  <Form.Control
                    type="url"
                    name="github"
                    value={formData.github}
                    onChange={handleChange}
                    placeholder="Ej: https://github.com/..."
                    disabled={uploading}
                    className="input"
                    onInvalid={(e) =>
                      handleCustomInvalid(e, null, 'Por favor, ingresá una URL válida de GitHub.')
                    }
                  />
                </Form.Group>
              </Col>
            </Row>

            {imagePreviewUrl && (
              <div className="d-flex align-items-center gap-3">
                <img
                  src={imagePreviewUrl}
                  alt={formData.name || 'Vista previa'}
                  className={styles.avatarPreview}
                />
                <span className="small text-secondary">
                  Foto de perfil seleccionada para subir
                </span>
              </div>
            )}

            <Form.Group controlId="imagen">
              <Form.Label className="label">Foto de Perfil (Subida a ImgBB) *</Form.Label>
              <Form.Control
                type="file"
                id="imagen"
                name="imagen"
                accept="image/*"
                onChange={handleFileChange}
                required
                disabled={uploading}
                className="input"
                onInvalid={(e) =>
                  handleCustomInvalid(e, 'Por favor, seleccioná una foto de perfil.')
                }
              />
            </Form.Group>

            <Form.Group controlId="bio">
              <Form.Label className="label">
                Biografía / Presentación <span className="text-secondary fw-normal">(Opcional)</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                placeholder="Reseña sobre su experiencia y rol dentro del equipo..."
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
                <CheckIcon /> {uploading ? 'Subiendo...' : 'Guardar'}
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