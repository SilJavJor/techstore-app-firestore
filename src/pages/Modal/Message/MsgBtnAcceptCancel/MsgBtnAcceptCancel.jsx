/* ==========================================================================
  Componente MessageBtnAcceptCancel.jsx
  Descripción: Modal de confirmación con React Bootstrap y paleta TechStore.
  Autor: Silvio Jorda
  Fecha: 2026-12-03
========================================================================== */

// Importaciones
import { Modal, Button } from 'react-bootstrap';
import { CancelIcon } from '../../../../components/UI/Icons/Cancel/CancelIcon';
import { CheckIcon } from '../../../../components/UI/Icons/CheckIcon/CheckIcon';

// Estilos
import styles from './MsgBtnAcceptCancel.module.css';

export function MsgBtnAcceptCancel({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmación',
  message,
  confirmText = 'Aceptar',
  cancelText = 'Cancelar',
  showCancel = true,
}) {
  const handleAccept = () => {
    if (onConfirm) onConfirm();

    onClose();
  };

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

        <div className="d-flex justify-content-center align-items-center gap-3 w-100">
          {showCancel && (
            <Button
              type="button"
              onClick={onClose}
              className={styles.cancelBtn}
            >
              <CancelIcon /> {cancelText}
            </Button>
          )}

          <Button
            type="button"
            onClick={handleAccept}
            className={`d-inline-flex align-items-center justify-content-center gap-2 ${styles.acceptBtn}`}
          >
            <CheckIcon /> {confirmText}
          </Button>
        </div>
      </Modal.Body>
    </Modal>
  );
}