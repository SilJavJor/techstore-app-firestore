/* ==========================================================================
  Componente ScrollNavigator.jsx
  Descripcion: Botones unificados de navegación rápida hacia arriba y abajo
  Autor: Silvio Jorda
  Date: 2026-12-03
========================================================================== */

// Importaciones
import { useState, useEffect } from 'react';
import { Button } from 'react-bootstrap';

// Estilos
import styles from './ScrollNavigator.module.css';

const getScrollVisibility = (threshold) => {
  if (typeof window === 'undefined') {
    return { showTop: false, showBottom: false };
  }

  const currentScroll = window.scrollY;

  const windowHeight = window.innerHeight;

  const fullHeight = document.documentElement.scrollHeight;

  return {
    showTop: currentScroll > threshold,
    showBottom: windowHeight + currentScroll < fullHeight - threshold,
  };
};

export function ScrollNavigator({ threshold = 200 }) {
  const [visibility, setVisibility] = useState(() =>
    getScrollVisibility(threshold)
  );

  useEffect(() => {
    let ticking = false;

    const handleScrollOrResize = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const next = getScrollVisibility(threshold);

          setVisibility((prev) =>
            prev.showTop === next.showTop && prev.showBottom === next.showBottom
              ? prev
              : next
          );
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScrollOrResize();

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });

    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    let resizeObserver;

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleScrollOrResize);

      resizeObserver.observe(document.body);
    }

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);

      window.removeEventListener('resize', handleScrollOrResize);

      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const scrollToBottom = () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  };

  if (!visibility.showTop && !visibility.showBottom) return null;

  return (
    <>
      {visibility.showBottom && (
        <Button
          type="button"
          onClick={scrollToBottom}
          className={`position-fixed rounded-circle d-flex align-items-center justify-content-center p-0 ${styles.scrollBtn} ${styles.scrollBottomBtn}`}
          aria-label="Ir abajo"
        >
          ↓
        </Button>
      )}

      {visibility.showTop && (
        <Button
          type="button"
          onClick={scrollToTop}
          className={`position-fixed rounded-circle d-flex align-items-center justify-content-center p-0 ${styles.scrollBtn} ${styles.scrollTopBtn}`}
          aria-label="Volver arriba"
        >
          ↑
        </Button>
      )}
    </>
  );
}