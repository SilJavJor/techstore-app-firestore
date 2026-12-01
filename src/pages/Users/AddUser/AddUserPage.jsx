/* ==========================================================================
  Componente AddUserPage.jsx
  Descripción: Página para el alta de usuarios en Firestore con estética
    homologada a Alta de Marcas y subida de avatar a ImgBB.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { Container, Card, Form, Row, Col, Button } from 'react-bootstrap';
import { useAddUserPage } from './useAddUserPage';
import { CustomFileInput } from '../../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../../Modal/MessageBtnAccept/MessageBtnAccept';

import styles from './AddUserPage.module.css';
import '../../../styles/Forms/Globals.css';
import '../../../styles/Titles/Titles.css';
import '../../../styles/Inputs/Inputs.css';
import '../../../styles/Buttons/ActionButtons.css';

export function AddUserPage() {
  const {
    formData,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleReset,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  } = useAddUserPage();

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
                    <option value="true">Activo (true / 0)</option>
                    <option value="false">Inactivo (false / 1)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {/* UID opcional */}
            <Form.Group controlId="id">
              <Form.Label className="label">
                UID de Firebase Auth{' '}
                <span className="text-muted fw-normal">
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

      <MessageBtnAccept
        isOpen={modalConfig.show}
        onClose={closeModal}
        title={modalConfig.title}
        message={modalConfig.message}
      />
    </Container>
  );
}