/* ==========================================================================
  Componente DataContext.jsx
  Descripcion: Proveedor Maestro que agrupa los sub-contextos independientes.
    ProductProvider - CategoryProvider - TeamProvider - FavoritesProvider,
    etc.
  Autor : Silvio Jorda
  Date : 2026-09-30
========================================================================== */

// Importaciones
import { TeamsProvider } from '../Teams/TeamsContext';
import { BrandsProvider } from '../Brands/BrandsContext';
import { ProductsProvider } from '../Products/ProductsContext';
import { CategoriesProvider } from '../Categories/CategoriesContext';
import { CuponsProvider } from '../Cupons/CuponsContext';
import { FavoritesProvider } from '../Favorites/FavoritesContext';
import { CartProvider } from '../Cart/CartContext';

export function DataProvider({ children }) {
  return (
    <TeamsProvider>
      <BrandsProvider>
        <CategoriesProvider>
          <ProductsProvider>
            <CuponsProvider>
              <FavoritesProvider>
                <CartProvider>
                  {children}
                </CartProvider>
              </FavoritesProvider>
            </CuponsProvider>
          </ProductsProvider>
        </CategoriesProvider>
      </BrandsProvider>
    </TeamsProvider>
  );
};