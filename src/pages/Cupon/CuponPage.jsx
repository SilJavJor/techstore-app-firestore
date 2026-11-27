/* ==========================================================================
  Componente CuponPage.jsx
  Descripción: Página para el alta de Cupones en Firestore con subida a ImgBB
    (estilo BrandPage).
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

import { Container, Card, Form, Button } from 'react-bootstrap';
import { useCuponPage } from './useCuponPage';
import { CustomFileInput } from '../../components/UI/CustomFileInput/CustomFileInput';
import { BroomIcon } from '../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../Modal/MessageBtnAccept/MessageBtnAccept';

import styles from './CuponPage.module.css';
import '../../styles/Forms/Globals.css';
import '../../styles/Titles/Titles.css';
import '../../styles/Inputs/Inputs.css';
import '../../styles/Buttons/ActionButtons.css';

export function CuponPage() {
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
    handleCustomInvalid,
  } = useCuponPage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className="title">Alta de Cupones</h1>

          <p className="subtitle">
            Ingresá los detalles para registrar e identificar los cupones promocionales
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
                className="input"
                onInvalid={(e) =>
                  handleCustomInvalid(e, 'Por favor, ingresá el identificador del cupón.')
                }
                onInput={(e) => e.target.setCustomValidity('')}
              />
            </Form.Group>

            <Form.Group controlId="expiration">
              <Form.Label className="label">
                Fecha de Vencimiento <span className="text-muted fw-normal">(Opcional)</span>
              </Form.Label>

              <Form.Control
                type="date"
                name="expiration"
                value={formData.expiration}
                onChange={handleChange}
                className="input"
              />
            </Form.Group>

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
                className="input"
                disabled={!!imageFile}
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
                className="input"
              />
            </Form.Group>

            <div className="d-flex gap-3 mt-3">
              <Button type="button" className="cleanBtn" onClick={handleReset} disabled={uploading}>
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