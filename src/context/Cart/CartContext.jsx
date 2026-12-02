/* ==========================================================================
  Componente CartContext.jsx
  Descripcion:  
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */

/* ==========================================================================
  Componente CartContext.jsx
  Descripción: Contexto para la gestión del carrito de compras con persistencia
    en localStorage.
  Autor: Silvio Jorda
  Date: 2026-09-30
========================================================================== */

/* ==========================================================================
  Componente CartContext.jsx
  Descripción: Contexto para la gestión del carrito de compras con persistencia
    en localStorage, suma, reducción parcial y eliminación de ítems.
  Autor: Silvio Jorda
  Fecha: 2026-11-16
========================================================================== */

/* ==========================================================================
  Componente CartContext.jsx
  Descripción: Contexto para la gestión del carrito de compras con persistencia
    en localStorage y sincronización con Firestore (users.cart) en login/logout.
  Autor: Silvio Jorda
  Fecha: 2026-12-01
========================================================================== */

/* eslint-disable react-refresh/only-export-components */
/* ==========================================================================
  Componente CartContext.jsx
  Descripción: Contexto para la gestión del carrito de compras con persistencia
    en localStorage y sincronización con Firestore (users.cart) en login/logout.
  Autor: Silvio Jorda
  Fecha: 2026-12-01
========================================================================== */

// Importaciones
import { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';

// Contexto
import { useAuth } from '../Authentication/AuthContext';

// Servicios
import { updateUserCart } from '../../services/ApiServiceUsers/apiServiceUsers';

export const CartContext = createContext();

let registerCartLogoutSync = null;

export const triggerCartSyncBeforeLogout = async () => {
  if (typeof registerCartLogoutSync === 'function') {
    await registerCartLogoutSync();
  }
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart debe ser usado dentro de un CartProvider');
  }

  return context;
};

const readLocalCart = () => {
  try {
    const savedCart = localStorage.getItem('techstore_cart');
    const parsed = savedCart ? JSON.parse(savedCart) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Error al leer el carrito desde localStorage:', e);
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();

  const [cart, setCart] = useState(() => readLocalCart());

  const cartRef = useRef(cart);
  const userRef = useRef(user);
  const lastLoadedUserIdRef = useRef(null);

  // Sincronización de refs fuera del render (cumple react-hooks/refs)
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Sincronización automática de cada cambio de 'cart' hacia localStorage
  useEffect(() => {
    try {
      localStorage.setItem('techstore_cart', JSON.stringify(cart));
    } catch (e) {
      console.error('Error al guardar el carrito en localStorage:', e);
    }
  }, [cart]);

  // Al iniciar sesión (cuando user?.id cambia), cargamos el carrito guardado en Firestore
  useEffect(() => {
    if (authLoading) return;

    if (user?.id) {
      if (lastLoadedUserIdRef.current !== String(user.id)) {
        const firestoreCart = Array.isArray(user.cart) ? user.cart : [];

        setCart(firestoreCart);
        lastLoadedUserIdRef.current = String(user.id);
      }
    } else if (lastLoadedUserIdRef.current !== null) {
      lastLoadedUserIdRef.current = null;
      setCart([]);
      try {
        localStorage.setItem('techstore_cart', JSON.stringify([]));
      } catch (e) {
        console.error('Error al limpiar techstore_cart en localStorage:', e);
      }
    }
  }, [user, authLoading]);

  // Guarda explícitamente un carrito en Firestore para un usuario dado
  const saveCartToFirestore = useCallback(async (userId, itemsToSave) => {
    if (!userId) return;
    const safeItems = Array.isArray(itemsToSave) ? itemsToSave : [];
    await updateUserCart(userId, safeItems);
  }, []);

  // Registra el callback que ejecutará AuthContext antes de signOut()
  useEffect(() => {
    registerCartLogoutSync = async () => {
      const currentUser = userRef.current;
      if (currentUser?.id) {
        try {
          await updateUserCart(currentUser.id, cartRef.current);
        } catch (err) {
          console.error('Error al guardar el carrito en Firestore durante logout:', err);
        }
      }
    };

    return () => {
      registerCartLogoutSync = null;
    };
  }, []);

  // Agregar o incrementar cantidad de un producto (inmutable)
  const addToCart = (product, quantity = 1) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((prod) => prod.id === product.id);

      if (existingIndex !== -1) {
        return prevCart.map((item, index) => {
          if (index !== existingIndex) return item;

          const maxStock = item.stock ?? Infinity;
          const nextQty = Math.min(item.quantity + quantity, maxStock);

          return { ...item, quantity: nextQty };
        });
      }

      return [...prevCart, { ...product, quantity }];
    });
  };

  // Restar una cantidad específica (por defecto 1, o N unidades) sin borrar todo el ítem
  const decreaseQuantity = (id, amount = 1) => {
    setCart((prevCart) =>
      prevCart.reduce((acc, item) => {
        if (item.id !== id) {
          acc.push(item);
          return acc;
        }

        const newQty = item.quantity - amount;
        if (newQty > 0) {
          acc.push({ ...item, quantity: newQty });
        }
        return acc;
      }, [])
    );
  };

  // Eliminar un producto completo (todas sus unidades)
  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter((product) => product.id !== id));
  };

  // Vaciar / Limpiar el carrito (y si hay usuario logueado, refleja el vacío en Firestore)
  const clearCart = async () => {
    setCart([]);
    try {
      localStorage.setItem('techstore_cart', JSON.stringify([]));
    } catch (e) {
      console.error('Error al limpiar techstore_cart en localStorage:', e);
    }

    const currentUser = userRef.current;
    if (currentUser?.id) {
      try {
        await saveCartToFirestore(currentUser.id, []);
      } catch (err) {
        console.error('Error al vaciar el carrito en Firestore:', err);
      }
    }
  };

  // Totales
  const totalQuantity = cart.reduce((acc, product) => acc + product.quantity, 0);
  const totalPrice = cart.reduce(
    (acc, product) => acc + (product.price || 0) * product.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        decreaseQuantity,
        removeFromCart,
        clearCart,
        saveCartToFirestore,
        totalQuantity,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};