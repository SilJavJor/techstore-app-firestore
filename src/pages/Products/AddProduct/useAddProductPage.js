/* ==========================================================================
  Hook: useAddProductPage.js
  Descripción: Encapsula estado, marcas, categorías, subida a ImgBB,
    validación y alta de productos en Firestore.
  Autor: Silvio Jorda
  Fecha: 2026-12-01
========================================================================== */

// Importaciones
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Contextos
import { useProducts } from '../../../context/Products/ProductsContext';
import { useCategories } from '../../../context/Categories/CategoriesContext';
import { useBrands } from '../../../context/Brands/BrandsContext';

const INITIAL_PRODUCT_DATA = {
  name: '',
  categoryId: '',
  brandId: '',
  price: '',
  stock: '',
  image: '',
  description: '',
  active: true,
};

export function useAddProductPage() {
  const navigate = useNavigate();

  const { addProduct } = useProducts();

  const { categories, loadingCategories, errorCategories } = useCategories();

  const { brands, loadingBrands, errorBrands } = useBrands();

  const [productData, setProductData] = useState(INITIAL_PRODUCT_DATA);

  const [imageFile, setImageFile] = useState(null);

  const [uploading, setUploading] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProductData((prev) => ({
      ...prev,
      [name]: name === 'active' ? value === 'true' : value,
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
  };

  const handleReset = () => {
    setProductData(INITIAL_PRODUCT_DATA);

    setImageFile(null);

    const fileInput = document.getElementById('archiveImage');

    if (fileInput) fileInput.value = '';
  };

  const handleBack = () => {
    navigate('/list-products');
  };

  const closeModal = () => {
    const shouldRedirect = modalConfig.redirectOnClose;

    setModalConfig({ show: false, title: '', message: '', redirectOnClose: false });

    if (shouldRedirect) {
      navigate('/list-products');
    }
  };

  const uploadToImgBB = async (file) => {
    const apiKey = import.meta.env.VITE_IMGBB_API_KEY;

    if (!apiKey) {
      throw new Error('La API Key de ImgBB no está definida en el archivo .env');
    }

    const uploadData = new FormData();

    uploadData.append('image', file);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: 'POST',
      body: uploadData,
    });

    const data = await response.json();
    if (!response.ok || !data?.success) {
      throw new Error(data?.error?.message || 'Error al subir la imagen a ImgBB.');
    }

    return data.data?.display_url || data.data?.url || '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = String(productData.name || '').trim();

    const isActive = Boolean(productData.active);

    if (!trimmedName) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'El nombre del producto no puede estar vacío.',
        redirectOnClose: false,
      });

      return;
    }

    if (!productData.brandId) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Por favor, seleccioná una marca para el producto.',
        redirectOnClose: false,
      });

      return;
    }

    if (!productData.categoryId) {
      setModalConfig({
        show: true,
        title: '¡ Atención !',
        message: 'Por favor, seleccioná una categoría para el producto.',
        redirectOnClose: false,
      });

      return;
    }

    const numericPrice = Number(productData.price);

    const numericStock = Number(productData.stock);

    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setModalConfig({
        show: true,
        title: '¡ Precio Inválido !',
        message: 'El precio del producto debe ser mayor a $ 0.',
        redirectOnClose: false,
      });

      return;
    }

    if (Number.isNaN(numericStock) || numericStock < 0) {
      setModalConfig({
        show: true,
        title: '¡ Stock Inválido !',
        message: 'El stock disponible no puede ser negativo.',
        redirectOnClose: false,
      });

      return;
    }

    const selectedBrand = brands?.find((b) => String(b.id) === String(productData.brandId));

    const selectedCategory = categories?.find(
      (c) => String(c.id) === String(productData.categoryId)
    );

    let imageUrl = String(productData.image || '').trim();

    try {
      setUploading(true);

      if (imageFile) {
        imageUrl = await uploadToImgBB(imageFile);
      }

      const now = new Date().toISOString();

      await addProduct({
        name: trimmedName,
        brandId: String(productData.brandId),
        categoryId: String(productData.categoryId),
        brandSlug: String(selectedBrand?.slug || '').trim().toLowerCase(),
        categorySlug: String(selectedCategory?.slug || '').trim().toLowerCase(),
        brand: selectedBrand?.name || '',
        category: selectedCategory?.name || '',
        price: numericPrice,
        stock: numericStock,
        image: imageUrl,
        description: String(productData.description || '').trim(),
        active: isActive,
        deleted: isActive ? 0 : 1,
        createdAt: now,
        updatedAt: null,
        deletedAt: isActive ? null : now,
      });

      handleReset();

      setModalConfig({
        show: true,
        title: '¡ Producto Registrado !',
        message: `El producto "${trimmedName}" se guardó correctamente en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al guardar el producto:', error);

      setModalConfig({
        show: true,
        title: '¡ Error !',
        message: `Ocurrió un error: ${error.message}`,
        redirectOnClose: false,
      });
    } finally {
      setUploading(false);
    }
  };

  return {
    productData,
    categories,
    loadingCategories,
    errorCategories,
    brands,
    loadingBrands,
    errorBrands,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleReset,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  };
}