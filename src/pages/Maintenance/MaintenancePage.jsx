/* ==========================================================================
  Componente SettingsPage.jsx
  Descripción: Panel de administración para auditar, vaciar selectivamente y
    recargar datos semilla (mock data) en localStorage para Productos, Categorías,
    Equipos, Favoritos y Carrito.
  Autor: Silvio Jorda
  Fecha: 2026-09-30
========================================================================== */

//import { useState } from 'react';
/* ==========================================================================
  Componente MaintenancePage.jsx
  Descripción: Panel de mantenimiento para auditar, limpiar selectivamente y
    restablecer datos semilla en Firestore / almacenamiento de TechStore,
    incluyendo Usuarios y Cupones.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

/* ==========================================================================
  Componente MaintenancePage.jsx
  Descripción: Panel de mantenimiento para auditar, limpiar selectivamente y
    restablecer datos semilla en Firestore / almacenamiento de TechStore,
    incluyendo Usuarios y Cupones, con botoneras inferiores alineadas.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

// Importaciones
import { Container, Card, Form, Button, Row, Col, Badge } from 'react-bootstrap';
import { BoltIcon } from '../../components/UI/Icons/BoltIcon/BoltIcon';
import { BroomIcon } from '../../components/UI/Icons/BroomIcon/BroomIcon';
import { CheckIcon } from '../../components/UI/Icons/CheckIcon/CheckIcon';
import { MessageBtnAccept } from '../Modal/MessageBtnAccept/MessageBtnAccept';
import { useMaintenancePage } from './useMaintenancePage';

// Estilos
import styles from './MaintenancePage.module.css';
import '../../styles/Checks/CheckBoxes.css';

const CLEAN_ITEMS = [
  { key: 'brands', label: 'Marcas' },
  { key: 'categories', label: 'Categorías' },
  { key: 'products', label: 'Productos' },
  { key: 'team', label: 'Equipo' },
  { key: 'cupons', label: 'Cupones' },
  { key: 'users', label: 'Usuarios' },
  { key: 'favorites', label: 'Favoritos' },
  { key: 'cart', label: 'Carrito' },
];

const LOAD_ITEMS = [
  { key: 'brands', label: 'Marcas' },
  { key: 'categories', label: 'Categorías' },
  { key: 'products', label: 'Productos' },
  { key: 'team', label: 'Equipo' },
  { key: 'cupons', label: 'Cupones' },
  { key: 'users', label: 'Usuarios' },
];

export function MaintenancePage() {
  const {
    stats,
    isBusy,
    modalConfig,
    closeModal,
    selectedCleanKeys,
    handleCleanCheck,
    handleSelectAllClean,
    handleExecuteClean,
    selectedLoadKeys,
    handleLoadCheck,
    handleSelectAllLoad,
    handleExecuteLoad,
  } = useMaintenancePage();

  return (
    <Container className="py-5 d-flex justify-content-center align-items-center">
      <Card className={`border-0 p-4 shadow-lg ${styles.card}`}>
        <Card.Body>
          <h1 className={styles.title}>Panel de Mantenimiento y Restablecimiento</h1>

          <p className={styles.subtitle}>
            Auditá, limpiá y restablecé las colecciones y estados de TechStore
          </p>

          {/* Estado actual */}
          <div
            className="mb-4 p-3 rounded"
            style={{ backgroundColor: '#111111', border: '1px solid #333' }}
          >
            <h5 className="fs-6 fw-bold mb-3" style={{ color: '#8de2d6' }}>
              📊 Estado Actual de Colecciones
            </h5>

            <Row className="g-2 text-center">
              {CLEAN_ITEMS.map(({ key, label }) => (
                <Col xs={6} sm={4} md={3} key={key}>
                  <div className="small text-light fw-medium mb-1">{label}</div>

                  <Badge bg="dark" className="border border-secondary">
                    {stats[key] ?? 0} ítems
                  </Badge>
                </Col>
              ))}
            </Row>
          </div>

          <Row className="g-4">
            {/* Limpieza */}
            <Col md={6}>
              <div
                className="p-3 h-100 rounded d-flex flex-column justify-content-between"
                style={{ backgroundColor: '#111', border: '1px solid #333' }}
              >
                <div>
                  <h5 className="fs-6 fw-bold mb-2 text-danger">
                    <BroomIcon color="#dc3545" /> Eliminar Datos Seleccionados
                  </h5>

                  <p className={styles.instructionText}>
                    Marcá los dominios que deseás vaciar:
                  </p>

                  {CLEAN_ITEMS.map(({ key, label }) => (
                    <Form.Check
                      key={key}
                      type="checkbox"
                      id={`clean-${key}`}
                      label={`Limpiar ${label} (${stats[key] ?? 0})`}
                      name={key}
                      checked={Boolean(selectedCleanKeys[key])}
                      onChange={handleCleanCheck}
                      disabled={isBusy}
                      className="mb-2"
                    />
                  ))}
                </div>

                <div>
                  <div className="d-flex justify-content-between align-items-center mt-3 mb-3">
                    <Button
                      type="button"
                      className={styles.subActionButton}
                      disabled={isBusy}
                      onClick={() => handleSelectAllClean(true)}
                    >
                      Marcar Todos
                    </Button>

                    <Button
                      type="button"
                      className={styles.subActionButton}
                      disabled={isBusy}
                      onClick={() => handleSelectAllClean(false)}
                    >
                      Desmarcar Todos
                    </Button>
                  </div>

                  <Button
                    type="button"
                    className={styles.cleanBtn}
                    disabled={isBusy}
                    onClick={handleExecuteClean}
                  >
                    <BroomIcon /> {isBusy ? 'Procesando...' : 'Eliminar Seleccionados'}
                  </Button>
                </div>
              </div>
            </Col>

            {/* Restablecer */}
            <Col md={6}>
              <div
                className="p-3 h-100 rounded d-flex flex-column justify-content-between"
                style={{ backgroundColor: '#111', border: '1px solid #333' }}
              >
                <div>
                  <h5 className="fs-6 fw-bold mb-2" style={{ color: '#8de2d6' }}>
                    <BoltIcon /> Cargar Datos Iniciales (Seed Data)
                  </h5>

                  <p className={styles.instructionText}>
                    Seleccioná qué colecciones semilla volver a generar:
                  </p>

                  {LOAD_ITEMS.map(({ key, label }) => (
                    <Form.Check
                      key={key}
                      type="checkbox"
                      id={`load-${key}`}
                      label={`Re-insertar ${label}`}
                      name={key}
                      checked={Boolean(selectedLoadKeys[key])}
                      onChange={handleLoadCheck}
                      disabled={isBusy}
                      className="mb-2"
                    />
                  ))}
                </div>

                <div>
                  <div className="d-flex justify-content-between align-items-center mt-3 mb-3">
                    <Button
                      type="button"
                      className={styles.subActionButton}
                      disabled={isBusy}
                      onClick={() => handleSelectAllLoad(true)}
                    >
                      Marcar Todos
                    </Button>

                    <Button
                      type="button"
                      className={styles.subActionButton}
                      disabled={isBusy}
                      onClick={() => handleSelectAllLoad(false)}
                    >
                      Desmarcar Todos
                    </Button>
                  </div>

                  <Button
                    type="button"
                    className={styles.submitBtn}
                    disabled={isBusy}
                    onClick={handleExecuteLoad}
                  >
                    <CheckIcon /> {isBusy ? 'Procesando...' : 'Restablecer Seleccionados'}
                  </Button>
                </div>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <MessageBtnAccept
        isOpen={modalConfig.show}
        onClose={closeModal}
        title={modalConfig.title}
        message={modalConfig.message}
        confirmText="Aceptar"
        showCancel={false}
      />
    </Container>
  );
}