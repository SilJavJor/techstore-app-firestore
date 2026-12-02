/* ==========================================================================
  Componente CartContext.jsx
  Descripción: Contexto para la gestión del carrito de compras con persistencia
    en localStorage y sincronización inmediata y en login/logout con Firestore
    (users.cart).
  Autor: Silvio Jorda
  Fecha: 2026-12-02
========================================================================== */

/* eslint-disable react-refresh/only-export-components */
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

// Normaliza los ítems del carrito y elimina propiedades undefined antes de persistir en Firestore
const normalizeCartArray = (list) => {
  if (!Array.isArray(list)) return [];

  return list
    .filter((item) => item && item.id !== undefined && item.id !== null)
    .map((item) => {
      const cleanItem = {};
      Object.entries(item).forEach(([key, value]) => {
        if (value !== undefined) {
          cleanItem[key] = value;
        }
      });

      const qty = Number(cleanItem.quantity);
      cleanItem.quantity = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1;

      return cleanItem;
    });
};

// Combina el carrito guardado en Firestore con posibles ítems agregados como invitado
const mergeCartArrays = (firestoreItems = [], localItems = []) => {
  const base = normalizeCartArray(firestoreItems);
  const incoming = normalizeCartArray(localItems);

  if (incoming.length === 0) return base;

  const merged = [...base];

  incoming.forEach((localItem) => {
    const existingIndex = merged.findIndex(
      (item) => String(item.id) === String(localItem.id)
    );

    if (existingIndex !== -1) {
      const existing = merged[existingIndex];
      const maxStock = existing.stock ?? localItem.stock ?? Infinity;
      const nextQty = Math.min(existing.quantity + localItem.quantity, maxStock);
      merged[existingIndex] = { ...existing, quantity: nextQty };
    } else {
      merged.push(localItem);
    }
  });

  return merged;
};

const readLocalCart = () => {
  try {
    const savedCart = localStorage.getItem('techstore_cart');
    const parsed = savedCart ? JSON.parse(savedCart) : [];
    return normalizeCartArray(parsed);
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

  // Sincronización de refs fuera del render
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

  // Al iniciar sesión, sincronizamos el carrito de Firestore con posibles ítems locales
  useEffect(() => {
    if (authLoading) return;

    if (user?.id) {
      if (lastLoadedUserIdRef.current !== String(user.id)) {
        const firestoreCart = normalizeCartArray(user.cart);
        const localGuestCart = normalizeCartArray(cartRef.current);
        const mergedCart = mergeCartArrays(firestoreCart, localGuestCart);

        cartRef.current = mergedCart;
        setCart(mergedCart);
        lastLoadedUserIdRef.current = String(user.id);

        if (JSON.stringify(mergedCart) !== JSON.stringify(firestoreCart)) {
          updateUserCart(user.id, mergedCart).catch((err) => {
            console.error('Error al sincronizar carrito inicial en Firestore:', err);
          });
        }
      }
    } else if (lastLoadedUserIdRef.current !== null) {
      lastLoadedUserIdRef.current = null;
      cartRef.current = [];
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
    const safeItems = normalizeCartArray(itemsToSave);
    await updateUserCart(userId, safeItems);
  }, []);

  // Registra el callback de respaldo que ejecutará AuthContext antes de signOut()
  useEffect(() => {
    registerCartLogoutSync = async () => {
      const currentUser = userRef.current;
      if (currentUser?.id) {
        try {
          await updateUserCart(currentUser.id, normalizeCartArray(cartRef.current));
        } catch (err) {
          console.error('Error al guardar el carrito en Firestore durante logout:', err);
        }
      }
    };

    return () => {
      registerCartLogoutSync = null;
    };
  }, []);

  // Helper interno para aplicar el nuevo estado del carrito y persistirlo en Firestore
  const applyAndPersistCart = async (nextCart) => {
    const safeCart = normalizeCartArray(nextCart);
    cartRef.current = safeCart;
    setCart(safeCart);

    const currentUser = userRef.current;
    if (currentUser?.id) {
      try {
        await updateUserCart(currentUser.id, safeCart);
      } catch (err) {
        console.error('Error al guardar el carrito en Firestore:', err);
      }
    }
  };

  // Agregar o incrementar cantidad de un producto (inmutable)
  const addToCart = async (product, quantity = 1) => {
    if (!product || product.id === undefined || product.id === null) return;

    const prevCart = cartRef.current;
    const existingIndex = prevCart.findIndex(
      (prod) => String(prod.id) === String(product.id)
    );

    let nextCart;
    if (existingIndex !== -1) {
      nextCart = prevCart.map((item, index) => {
        if (index !== existingIndex) return item;

        const maxStock = item.stock ?? Infinity;
        const nextQty = Math.min(item.quantity + quantity, maxStock);

        return { ...item, quantity: nextQty };
      });
    } else {
      const maxStock = product.stock ?? Infinity;
      const initialQty = Math.min(Math.max(1, quantity), maxStock);
      nextCart = [...prevCart, { ...product, quantity: initialQty }];
    }

    await applyAndPersistCart(nextCart);
  };

  // Restar una cantidad específica (por defecto 1, o N unidades) sin borrar todo el ítem
  const decreaseQuantity = async (id, amount = 1) => {
    const prevCart = cartRef.current;
    const nextCart = prevCart.reduce((acc, item) => {
      if (String(item.id) !== String(id)) {
        acc.push(item);
        return acc;
      }

      const newQty = item.quantity - amount;
      if (newQty > 0) {
        acc.push({ ...item, quantity: newQty });
      }
      return acc;
    }, []);

    await applyAndPersistCart(nextCart);
  };

  // Eliminar un producto completo (todas sus unidades)
  const removeFromCart = async (id) => {
    const prevCart = cartRef.current;
    const nextCart = prevCart.filter((product) => String(product.id) !== String(id));

    await applyAndPersistCart(nextCart);
  };

  // Vaciar / Limpiar el carrito (y si hay usuario logueado, refleja el vacío en Firestore)
  const clearCart = async () => {
    cartRef.current = [];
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