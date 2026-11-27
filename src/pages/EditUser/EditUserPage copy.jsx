/* ==========================================================================
  Componente EditUserPage.jsx
  Descripción: Página para la edición de usuarios en Firestore con estética
    homologada a Alta de Marcas y subida de avatar a ImgBB.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { Container, Card, Form, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { useEditUserPage } from './useEditUserPage';
import { CustomFileInput } from '../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../Modal/MessageBtnAccept/MessageBtnAccept';

import styles from './EditUserPage.module.css';
import '../../styles/Forms/Globals.css';
import '../../styles/Titles/Titles.css';
import '../../styles/Inputs/Inputs.css';
import '../../styles/Buttons/ActionButtons.css';

export function EditUserPage() {
  const {
    targetUser,
    loadingUsers,
    isSelfAccount,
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
  } = useEditUserPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Editar Usuario</h1>

          {loadingUsers ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: '#8de2d6' }} role="status" />
              <p className="mt-3 text-secondary">Cargando datos del usuario...</p>
            </div>
          ) : !targetUser ? (
            <div className="d-flex flex-column gap-3 mt-3">
              <Alert variant="danger" className="mb-0">
                No se encontró el usuario solicitado en Firestore.
              </Alert>

              <Button type="button" className="cleanBtn" onClick={handleBack}>
                Volver al Listado
              </Button>
            </div>
          ) : (
            <>
              <p className="subtitle">
                Modificá los datos del perfil de <strong>{targetUser.email}</strong>
              </p>

              <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                {/* UID de referencia (solo lectura) */}
                <Form.Group controlId="uidReadOnly">
                  <Form.Label className="label">ID / UID de Firestore</Form.Label>

                  <Form.Control
                    type="text"
                    value={targetUser.id}
                    readOnly
                    className="readOnlyInput"
                  />
                </Form.Group>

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
                        onInput={(e) => e.target.setCustomValidity('')}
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
                        onInput={(e) => e.target.setCustomValidity('')}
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
                        disabled={uploading || isSelfAccount}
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
                        disabled={uploading || isSelfAccount}
                        className="input"
                      >
                        <option value="true">Activo (true / 0)</option>
                        <option value="false">Inactivo (false / 1)</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>

                {/* Vista previa del avatar actual si existe */}
                {formData.image && !imageFile && (
                  <div className="d-flex align-items-center gap-3">
                    <img
                      src={formData.image}
                      alt={formData.name || formData.email}
                      className={styles.avatarPreview}
                    />
                    <span className="small text-secondary">Avatar actual</span>
                  </div>
                )}

                {/* Subida de Imagen / Avatar */}
                <CustomFileInput
                  controlId="archiveImage"
                  label={
                    <>
                      Imagen / Avatar{' '}
                      <span className="text-muted fw-normal">(Subida a ImgBB)</span>
                    </>
                  }
                  onChange={handleFileChange}
                />

                {/* URL directa de Imagen */}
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

                {/* Botones de Acción */}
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
                    <BroomIcon /> Restablecer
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