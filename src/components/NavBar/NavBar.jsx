/* ==========================================================================
  Componente NavBar.jsx
  Descripción: Componente de navegación con menú desplegable condicional 
    para administradores en la sección de Productos, Carrito y Nosotros.
  Autor: Silvio Jorda
  Fecha: 2026-09-30
========================================================================== */

// Importaciones
import { Link } from 'react-router-dom';
import { Nav, NavDropdown } from 'react-bootstrap';

// Contexto
import { useAuth } from '../../context/Authentication/AuthContext';

// Estilos
import styles from './NavBar.module.css';

export function NavBar() {
  const { isAdmin } = useAuth();

  return (
    <Nav className="align-items-center">
      {/* Inicio */}
      <Nav.Link as={Link} to="/" className={styles.navLink}>
        Inicio
      </Nav.Link>

      {/* Productos */}
      {/* Si es Admin */}
      {isAdmin ? (
        <NavDropdown 
          title={<span className={styles.navLink}>Productos</span>} 
          id="products-dropdown"
          menuVariant="dark"
        >
          <NavDropdown.Item as={Link} to="/products" className={styles.dropdownLink}>
            Ver Catálogo
          </NavDropdown.Item>

          <NavDropdown.Divider />

          <NavDropdown.Item as={Link} to="/list-brands" className={styles.dropdownLink}>
            Marcas
          </NavDropdown.Item>

          <NavDropdown.Item as={Link} to="/add-brand" className={styles.dropdownLink}>
            Agregar Marca
          </NavDropdown.Item>

          <NavDropdown.Divider />

          <NavDropdown.Item as={Link} to="/list-categories" className={styles.dropdownLink}>
            Categorias
          </NavDropdown.Item>

          <NavDropdown.Item as={Link} to="/add-category" className={styles.dropdownLink}>
            Agregar Categoria
          </NavDropdown.Item>

          <NavDropdown.Divider />

          <NavDropdown.Item as={Link} to="/list-products" className={styles.dropdownLink}>
            Productos
          </NavDropdown.Item>

          <NavDropdown.Item as={Link} to="/add-product" className={styles.dropdownLink}>
            Agregar Producto
          </NavDropdown.Item>
        </NavDropdown>
      ) : (
        <Nav.Link as={Link} to="/products" className={styles.navLink}>
          {/* Si no es Admin */}
          Productos
        </Nav.Link>
      )}

      {/* Carrito */}
      <Nav.Link as={Link} to="/cart" className={styles.navLink}>
        Carrito
      </Nav.Link>

      {/* Contáctanos */}
      <Nav.Link as={Link} to="/contactus" className={styles.navLink}>
        Contáctanos
      </Nav.Link>

      {/* Nosotros */}
      {isAdmin ? (
        <NavDropdown 
          title={<span className={styles.navLink}>Nosotros</span>} 
          id="aboutus-dropdown"
          menuVariant="dark"
        >
          {/* Si es Admin */}
          <NavDropdown.Item as={Link} to="/aboutus" className={styles.dropdownLink}>
            Ver Equipo
          </NavDropdown.Item>

          <NavDropdown.Divider />

          <NavDropdown.Item as={Link} to="/list-teams" className={styles.dropdownLink}>
            Integrantes
          </NavDropdown.Item>

          <NavDropdown.Item as={Link} to="/add-team" className={styles.dropdownLink}>
            Agregar Integrante
          </NavDropdown.Item>
        </NavDropdown>
      ) : (
        <Nav.Link as={Link} to="/aboutus" className={styles.navLink}>
        {/* Si no es Admin */}
        Nosotros
        </Nav.Link>
      )}

      {/* Administracion */}
      {isAdmin && (
        <NavDropdown
          title={<span className={styles.navLink}>Administración</span>}
          id="maintenance-dropdown"
          menuVariant="dark"
        >
          <NavDropdown.Item as={Link} to="/list-users" className={styles.dropdownLink}>
            Usuarios
          </NavDropdown.Item>

          <NavDropdown.Item as={Link} to="/add-user" className={styles.dropdownLink}>
            Agregar Usuario
          </NavDropdown.Item>

          <NavDropdown.Divider />

          <NavDropdown.Item as={Link} to="/list-cupons" className={styles.dropdownLink}>
            Cupones
          </NavDropdown.Item>

          <NavDropdown.Item as={Link} to="/add-cupon" className={styles.dropdownLink}>
            Agregar Cupón
          </NavDropdown.Item>

          <NavDropdown.Divider />

          <NavDropdown.Item as={Link} to="/maintenance" className={styles.dropdownLink}>
            Mantenimiento
          </NavDropdown.Item>
        </NavDropdown>
      )}
    </Nav>
  );
}