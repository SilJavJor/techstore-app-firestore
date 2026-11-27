/* ==========================================================================
  Componente EditTeamPage.jsx
  Descripción: Página para la edición de integrantes del equipo en Firestore
    sin mostrar ID.
  Autor: Silvio Jorda
  Fecha: 2026-11-27
========================================================================== */

import { Container, Card, Form, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { useEditTeamPage } from './useEditTeamPage';
import { BroomIcon } from '../../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

import styles from './EditTeamPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function EditTeamPage() {
  const {
    targetMember,
    loadingTeam,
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
  } = useEditTeamPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Editar Integrante</h1>

          {loadingTeam ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando datos del integrante...</p>
            </div>
          ) : !targetMember ? (
            <div className="d-flex flex-column gap-3 mt-3">
              <Alert variant="danger" className="mb-0">
                No se encontró el integrante solicitado en Firestore.
              </Alert>

              <Button type="button" className="cleanBtn" onClick={handleBack}>
                Volver al Listado
              </Button>
            </div>
          ) : (
            <>
              <p className="subtitle">
                Modificá los datos del perfil de <strong>{targetMember.name}</strong>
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
                    onInput={(e) => e.target.setCustomValidity('')}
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
                    onInput={(e) => e.target.setCustomValidity('')}
                  />
                </Form.Group>

                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group controlId="linkedin">
                      <Form.Label className="label">
                        Perfil de LinkedIn <span className="text-muted fw-normal">(Opcional)</span>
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
                        onInput={(e) => e.target.setCustomValidity('')}
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="github">
                      <Form.Label className="label">
                        Perfil de GitHub <span className="text-muted fw-normal">(Opcional)</span>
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
                        onInput={(e) => e.target.setCustomValidity('')}
                      />
                    </Form.Group>
                  </Col>
                </Row>

                {formData.image && !imageFile && (
                  <div className="d-flex align-items-center gap-3">
                    <img
                      src={formData.image}
                      alt={formData.name}
                      className={styles.avatarPreview}
                    />
                    <span className="small text-secondary">Foto actual</span>
                  </div>
                )}

                <Form.Group controlId="imagen">
                  <Form.Label className="label">
                    Nueva Foto de Perfil{' '}
                    <span className="text-muted fw-normal">(Opcional — Subida a ImgBB)</span>
                  </Form.Label>
                  <Form.Control
                    type="file"
                    id="imagen"
                    name="imagen"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="input"
                    onInput={(e) => e.target.setCustomValidity('')}
                  />
                </Form.Group>

                <Form.Group controlId="bio">
                  <Form.Label className="label">
                    Biografía / Presentación <span className="text-muted fw-normal">(Opcional)</span>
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