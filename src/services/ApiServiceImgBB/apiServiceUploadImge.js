/* ==========================================================================
  Servicio de Datos ImgBB (apiServiceUploadImage.js)
  Responsabilidad: 
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

const IMGBB_UPLOAD_URL = 'https://api.imgbb.com/1/upload';

export const uploadToImgBB = async (file) => {
  if (!file) {
    throw new Error('No se seleccionó ningún archivo para subir.');
  }

  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;

  if (!apiKey) {
    throw new Error('Falta configurar VITE_IMGBB_API_KEY en las variables de entorno.');
  }

  const formData = new FormData();

  formData.append('image', file);

  const response = await fetch(`${IMGBB_UPLOAD_URL}?key=${apiKey}`, {
    method: 'POST',
    body: formData,
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result?.error?.message || 'Error al subir la imagen a ImgBB.');
  }

  return result.data.url;
};

