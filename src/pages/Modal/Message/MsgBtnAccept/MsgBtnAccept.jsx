/* ==========================================================================
  Componente MessageBtnAccept.jsx
  Descripción: Ventana emergente informativa con React Bootstrap y paleta TechStore.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { Modal, Button } from 'react-bootstrap';
import { CheckIcon } from '../../../../components/UI/Icons/CheckIcon/CheckIcon';

// Estilos
import styles from './MsgBtnAccept.module.css';

export function MsgBtnAccept({
  isOpen,
  onClose,
  title = 'Atención',
  message,
  acceptText = 'Aceptar',
}) {
  return (
    <Modal
      show={isOpen}
      onHide={onClose}
      centered
      backdropClassName={styles.backdrop}
      dialogClassName={styles.modalDialog}
      contentClassName={styles.modalCard}
    >
      <Modal.Body className="p-0">
        <h3 className={styles.title}>{title}</h3>

        <p className={styles.message}>{message}</p>

        <div className="d-flex justify-content-center align-items-center w-100">
          <Button
            type="button"
            onClick={onClose}
            className={`d-inline-flex align-items-center justify-content-center gap-2 ${styles.acceptBtn}`}
          >
            <CheckIcon /> {acceptText}
          </Button>
        </div>
      </Modal.Body>
    </Modal>
  );
}