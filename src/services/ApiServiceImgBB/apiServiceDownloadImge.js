/* ==========================================================================
  Servicio de Datos ImgBB (apiServiceDownloadImage.js)
  Responsabilidad: 
  Autor: Silvio Jorda
  Fecha: 2026-11-26
========================================================================== */

export const downloadImageFromUrl = async (imageUrl, filename = 'imagen.jpg') => {
  if (!imageUrl) {
    throw new Error('No se proporcionó una URL de imagen válida.');
  }

  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error('No se pudo descargar la imagen desde el servidor.');
  }

  const blob = await response.blob();

  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(objectUrl);
};