/* ==========================================================================
  Hook: useEditProductPage.js
  Descripción: Carga el producto por parámetro de ruta y gestiona su edición
    en Firestore (con soporte de subida a ImgBB) sin exponer el ID en el
    formulario.
  Autor: Silvio Jorda
  Fecha: 2026-12-02
========================================================================== */

// Importaciones
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// Contextos
import { useProducts } from '../../../context/Products/ProductsContext';
import { useCategories } from '../../../context/Categories/CategoriesContext';
import { useBrands } from '../../../context/Brands/BrandsContext';

// Servicio
import { uploadToImgBB } from '../../../services/ApiServiceImgBB/apiServiceUploadImge';

export function useEditProductPage() {
  const { id } = useParams();

  const navigate = useNavigate();

  const { allProducts, loadingProducts, updateProduct } = useProducts();

  const { categories, allCategories, loadingCategories, errorCategories } = useCategories();

  const { brands, allBrands, loadingBrands, errorBrands } = useBrands();

  const targetProduct = useMemo(
    () => (allProducts || []).find((p) => String(p.id) === String(id)) || null,
    [allProducts, id]
  );

  const initialProductData = useMemo(() => {
    if (!targetProduct) {
      return {
        name: '',
        categoryId: '',
        brandId: '',
        price: '',
        stock: '',
        image: '',
        description: '',
        active: true,
      };
    }

    const matchedBrand =
      (allBrands || []).find((b) => String(b.id) === String(targetProduct.brandId)) ||
      (allBrands || []).find(
        (b) =>
          targetProduct.brandSlug &&
          String(b.slug || '').toLowerCase() === String(targetProduct.brandSlug).toLowerCase()
      );

    const matchedCategory =
      (allCategories || []).find((c) => String(c.id) === String(targetProduct.categoryId)) ||
      (allCategories || []).find(
        (c) =>
          targetProduct.categorySlug &&
          String(c.slug || '').toLowerCase() ===
            String(targetProduct.categorySlug).toLowerCase()
      );

    const isActive = Number(targetProduct.deleted) !== 1 && targetProduct.active !== false;

    return {
      name: targetProduct.name || '',
      brandId: matchedBrand ? String(matchedBrand.id) : targetProduct.brandId || '',
      categoryId: matchedCategory ? String(matchedCategory.id) : targetProduct.categoryId || '',
      price: targetProduct.price ?? '',
      stock: targetProduct.stock ?? '',
      image: targetProduct.image || '',
      description: targetProduct.description || '',
      active: isActive,
    };
  }, [targetProduct, allBrands, allCategories]);

  // Si el producto tenía asociada una marca/categoría actualmente inactiva, la incluimos en el select
  const selectableBrands = useMemo(() => {
    const activeList = brands || [];

    if (!initialProductData.brandId) return activeList;

    const exists = activeList.some((b) => String(b.id) === String(initialProductData.brandId));

    if (exists) return activeList;

    const current = (allBrands || []).find(
      (b) => String(b.id) === String(initialProductData.brandId)
    );

    return current ? [current, ...activeList] : activeList;
  }, [brands, allBrands, initialProductData.brandId]);

  const selectableCategories = useMemo(() => {
    const activeList = categories || [];

    if (!initialProductData.categoryId) return activeList;

    const exists = activeList.some(
      (c) => String(c.id) === String(initialProductData.categoryId)
    );

    if (exists) return activeList;

    const current = (allCategories || []).find(
      (c) => String(c.id) === String(initialProductData.categoryId)
    );

    return current ? [current, ...activeList] : activeList;
  }, [categories, allCategories, initialProductData.categoryId]);

  const [draftForId, setDraftForId] = useState(null);

  const [draftValues, setDraftValues] = useState(null);

  const [imageFile, setImageFile] = useState(null);

  const [uploading, setUploading] = useState(false);

  const [modalConfig, setModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  const productData = useMemo(() => {
    if (targetProduct && draftForId === String(targetProduct.id) && draftValues) {
      return { ...initialProductData, ...draftValues };
    }
    return initialProductData;
  }, [targetProduct, draftForId, draftValues, initialProductData]);

  const handleCustomInvalid = (e, customMsg, typeMismatchMsg) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(customMsg || 'Por favor, completá este campo.');
    } else if (e.target.validity.typeMismatch) {
      e.target.setCustomValidity(typeMismatchMsg || 'El formato ingresado no es válido.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    const nextVal = name === 'active' ? value === 'true' : value;

    setDraftForId(targetProduct ? String(targetProduct.id) : null);

    setDraftValues((prev) => ({
      ...(prev || {}),
      [name]: nextVal,
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
  };

  const handleRestoreOriginal = () => {
    setDraftForId(null);

    setDraftValues(null);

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!targetProduct) return;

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

    const selectedBrand = (allBrands || []).find(
      (b) => String(b.id) === String(productData.brandId)
    );
    const selectedCategory = (allCategories || []).find(
      (c) => String(c.id) === String(productData.categoryId)
    );

    let resolvedImage = String(productData.image || '').trim();

    try {
      setUploading(true);

      if (imageFile) {
        resolvedImage = await uploadToImgBB(imageFile);
      }

      const now = new Date().toISOString();

      await updateProduct(targetProduct.id, {
        name: trimmedName,
        brandId: String(productData.brandId),
        categoryId: String(productData.categoryId),
        brandSlug: String(selectedBrand?.slug || '').trim().toLowerCase(),
        categorySlug: String(selectedCategory?.slug || '').trim().toLowerCase(),
        brand: selectedBrand?.name || '',
        category: selectedCategory?.name || '',
        price: numericPrice,
        stock: numericStock,
        image: resolvedImage,
        description: String(productData.description || '').trim(),
        active: isActive,
        deleted: isActive ? 0 : 1,
        updatedAt: now,
        deletedAt: isActive ? null : targetProduct.deletedAt || now,
      });

      setDraftForId(null);

      setDraftValues(null);

      setImageFile(null);

      setModalConfig({
        show: true,
        title: '¡ Producto Actualizado !',
        message: `Los datos de "${trimmedName}" se guardaron correctamente en Firestore.`,
        redirectOnClose: true,
      });
    } catch (error) {
      console.error('Error al actualizar el producto:', error);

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
    targetProduct,
    loadingProducts,
    productData,
    categories: selectableCategories,
    loadingCategories,
    errorCategories,
    brands: selectableBrands,
    loadingBrands,
    errorBrands,
    imageFile,
    uploading,
    modalConfig,
    closeModal,
    handleChange,
    handleFileChange,
    handleRestoreOriginal,
    handleSubmit,
    handleBack,
    handleCustomInvalid,
  };
}