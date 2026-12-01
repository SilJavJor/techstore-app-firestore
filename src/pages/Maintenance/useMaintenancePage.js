/* ==========================================================================
  Hook: useMaintenancePage.js
  Descripción: Orquesta las estadísticas, limpieza y carga de semillas junto
    al estado del modal para MaintenancePage.
  Autor: Silvio Jorda
  Fecha: 2026-11-17
========================================================================== */

// Importaciones
/* ==========================================================================
  Hook: useMaintenancePage.js
  Descripción: Orquesta estadísticas, limpieza selectiva y carga de semillas
    junto al estado del modal para MaintenancePage.
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

// Importaciones
import { useState } from 'react';
import { useMaintenanceStats } from '../../hooks/UseMaintenance/useMaintenanceStats';
import { useMaintenanceClean } from '../../hooks/UseMaintenance/useMaintenanceClean';
import { useMaintenanceLoad } from '../../hooks/UseMaintenance/useMaintenanceLoad';

export function useMaintenancePage() {
  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
  });

  const { stats, storageStats } = useMaintenanceStats();

  const cleanActions = useMaintenanceClean(setModalConfig);

  const loadActions = useMaintenanceLoad(setModalConfig);

  const closeModal = () => setModalConfig({ show: false, title: '', message: '' });

  const isBusy = cleanActions.cleaningBusy || loadActions.loadingSeedBusy;

  return {
    stats,
    storageStats,
    isBusy,
    modalConfig,
    closeModal,
    ...cleanActions,
    ...loadActions,
  };
}