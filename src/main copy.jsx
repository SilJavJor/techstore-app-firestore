/* ==========================================================================
  Componente Main.jsx
  Descripcion: Componente principal de la aplicación, que renderiza el componente
    App.jsx y envuelve la aplicación en los contextos necesarios. 
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */


// Importaciones
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import React from 'react';

// Contextos
import { AuthProvider } from './context/AuthContext/AuthContext';
import { DataProvider } from './context/DataContext/DataContext';

// Prueba DB
import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase/config";

// Probar que pasa al cambiar el orden de los imports, si se rompe la app o no
// Estilos
import './index.css';
import App from './App.jsx';

// Se debe cambiár este valor a false para desactivar el StricMode
const ENABLE_STRICT_MODE = false;

// eslint-disable-next-line react-refresh/only-export-components
const StrictWrapper = ENABLE_STRICT_MODE ? React.StrictMode : React.Fragment;

// Prueba DB
getDoc(doc(db, "users", "_ping_test"))
  .then((snap) => console.log("✅ Firestore conectado. Existe _ping_test:", snap.exists()))
  .catch((err) => console.error("❌ Error Firestore:", err.code, err.message));

createRoot(document.getElementById('root')).render(
  <StrictWrapper>
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <App />
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictWrapper>
);