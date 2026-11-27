/* ==========================================================================
  Componente App.jsx
  Descripcion: Componente principal de la aplicación que define las rutas
    y la estructura general de la aplicación.
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */


// Importaciones
import { Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Layout } from './components/Layout/Layout';
import { ProtectedRoute } from './components/ProtectedRoute/ProtectedRoute';
import { ProductListContainer } from './components/ProductListContainer/ProductListContainer';

// Paginas
import { HomePage } from './pages/Home/HomePage';
import { ProductDetail } from './pages/ProductDetail/ProductDetail';
import { CartPage } from './pages/Cart/CartPage';
import { ProductPage } from './pages/Product/ProductPage';
import { BrandPage } from './pages/Brand/BrandPage';
import { CategoryPage } from './pages/Category/CategoryPage';
import { AddTeamPage } from './pages/Teams/AddTeam/AddTeamPage';
import { EditTeamPage } from './pages/Teams/EditTeam/EditTeamPage';
import { TeamsPage } from './pages/Teams/TeamsPage/TeamsPage';
import { ContactUsPage } from './pages/ContactUs/ContactUsPage';
import { LoginPage } from './pages/Login/LoginPage';
import { RegisterPage } from './pages/Register/RegisterPage';
import { AboutUsPage } from './pages/AboutUs/AboutUsPage';
import { CuponsPage } from './pages/Cupons/CuponsPage';
import { AddCuponPage } from './pages/AddCupon/AddCuponPage';
import { EditCuponPage } from './pages/EditCupon/EditCuponPage';
import { UsersPage } from './pages/Users/UsersPage';
import { AddUserPage } from './pages/AddUser/AddUserPage';
import { EditUserPage } from './pages/EditUser/EditUserPage';
import { MaintenancePage } from './pages/Maintenance/MaintenancePage';
import { NotFoundPage } from './pages/NotFound/NotFoundPage';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Inicio */}
        <Route path="/" element={<HomePage />} />

        {/* Productos */}
        <Route path="/products" element={<ProductListContainer greeting="Catálogo de Productos" />} />

        {/* Detalle de un unico producto */}
        <Route path="/product/:id" element={<ProductDetail />} />

        {/* ABMC de Marcas - CRUD */}
        <Route path="/add-brand" element={
            <ProtectedRoute>
              <BrandPage />
            </ProtectedRoute>
          }
        />

        {/* ABMC de Categorias - CRUD */}
        <Route path="/add-category" element={
            <ProtectedRoute>
              <CategoryPage />
            </ProtectedRoute>
          }
        />


        {/* ABMC de Pproductos - CRUD */}
        <Route path="/add-product" element={
            <ProtectedRoute>
              <ProductPage />
            </ProtectedRoute>
          }
        />

        {/* / Carrito de compras */}
        <Route path="/cart" element={<CartPage />} />

        {/* Contactanos */}
        <Route path="/contactus" element={<ContactUsPage />} />

        {/* Login */}
        <Route path="/login" element={<LoginPage />} />

        {/* Registro de usuarios */}
        <Route path="/register" element={<RegisterPage />} />

        {/* Acreca de... */}
        <Route path="/aboutus" element={<AboutUsPage />} />

        {/* Listado de equipo */}
        <Route path="/teams" element={
            <ProtectedRoute>
              <TeamsPage />
            </ProtectedRoute>
          }
        />
        {/* Alta de equipo - CRUD */}
        <Route path="/add-team" element={
            <ProtectedRoute>
              <AddTeamPage />
            </ProtectedRoute>
          }
        />

        {/* Edicion de equipo - CRUD */}
        <Route path="/edit-team/:id" element={
            <ProtectedRoute>
              <EditTeamPage />
            </ProtectedRoute>
          }
        />

        {/* Listado de usuarios */}
        <Route path="/users" element={
            <ProtectedRoute>
              <UsersPage />
            </ProtectedRoute>
          }
        />

        {/* Alta de usuarios - CRUD */}
        <Route path="/add-user" element={
            <ProtectedRoute>
              <AddUserPage /> 
            </ProtectedRoute>
          }
        />

        {/* Edicion de usuarios - CRUD */}
        <Route path="/edit-user/:id" element={
            <ProtectedRoute>
              <EditUserPage /> 
            </ProtectedRoute>
          }
        />

        {/* Listado de cuponess */}
        <Route path="/cupons" element={
            <ProtectedRoute>
              <CuponsPage />
            </ProtectedRoute>
          }
        />

        {/* Alta de cupones - CRUD */}
        <Route path="/add-cupon" element={
            <ProtectedRoute>
              <AddCuponPage />
            </ProtectedRoute>
          }
        />

        {/* Alta de cupones - CRUD */}
        <Route path="/edit-cupon/:id" element={
            <ProtectedRoute>
              <EditCuponPage />
            </ProtectedRoute>
          }
        />

        {/* Mantenimiento */}
        <Route path="/maintenance" element={
            <ProtectedRoute>
              <MaintenancePage />
            </ProtectedRoute>
          }
        />

        {/* Paginas no encontradas (404) */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;