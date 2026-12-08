/* ==========================================================================
  Hook: useAddProductPage.js
  Descripción: Encapsula estado, marcas, categorías, subida a ImgBB,
    validación y alta de productos en Firestore. Muestra el botón Volver
    únicamente si se ingresó desde la vista de administración.
  Autor: Silvio Jorda
  Fecha: 2026-12-08
========================================================================== */

// Importaciones
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// Contextos
import { useProducts } from '../../../context/Products/ProductsContext';
import { useCategories } from '../../../context/Categories/CategoriesContext';
import { useBrands } from '../../../context/Brands/BrandsContext';

// Servicio
import { uploadToImgBB } from '../../../services/ApiServiceImgBB/apiServiceUploadImge';

const INITIAL_PRODUCT_DATA = {
  name: '',
  categoryId: '',
  brandId: '',
  price: '',
  stock: '',
  oferta: false,
  image: '',
  description: '',
  active: true,
};

export function useAddProductPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const showBackButton = Boolean(location.state?.fromAdmin);

  const { addProduct } = useProducts();
  const { categories, loadingCategories, errorCategories } = useCategories();
  const { brands, loadingBrands, errorBrands } = useBrands();

  const [productData, setProductData] = useState(INITIAL_PRODUCT_DATA);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const previewUrlRef = useRef('');

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const clearLocalPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
    setImagePreviewUrl('');
  };

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    e.target.setCustomValidity('');
    const { name, value } = e.target;

    setProductData((prev) => ({
      ...prev,
      [name]: name === 'active' || name === 'oferta' ? value === 'true' : value,
    }));
  };

  const handleFileChange = (e) => {
    clearLocalPreview();

    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const objectUrl = URL.createObjectURL(file);
      previewUrlRef.current = objectUrl;
      setImageFile(file);
      setImagePreviewUrl(objectUrl);
    } else {
      setImageFile(null);
    }
  };

  const handleReset = () => {
    setProductData(INITIAL_PRODUCT_DATA);
    setImageFile(null);
    clearLocalPreview();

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = String(productData.name || '').trim();
    const isActive = Boolean(productData.active);
    const isOferta = Boolean(productData.oferta);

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

    let imageUrl = String(productData.image || '').trim();

    if (!imageFile && imageUrl && !/^(https?:\/\/|\.{0,2}\/).+/i.test(imageUrl)) {
      setModalConfig({
        show: true,
        title: '¡ Ruta o URL Inválida !',
        message: 'Ingresá una URL válida (http:// o https://) o una ruta local (./ o ../).',
        redirectOnClose: false,
      });
      return;
    }

    const selectedBrand = (brands || []).find(
      (b) => String(b.id) === String(productData.brandId)
    );

    const selectedCategory = (categories || []).find(
      (c) => String(c.id) === String(productData.categoryId)
    );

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
        oferta: isOferta,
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
    imagePreviewUrl,
    uploading,
    showBackButton,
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