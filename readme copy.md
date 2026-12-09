# <img src="https://api.iconify.design/mdi:lightning-bolt.svg?color=%238DE2D6" width="32" alt="TechStore" /> TechStore - E-Commerce de Tecnología

**TechStore** es una plataforma de comercio electrónico orientada a la venta de componentes de hardware, periféricos y tecnología de alta gama. La aplicación está desarrollada como una **Single Page Application (SPA)** responsiva en **React**, con arquitectura desacoplada mediante Custom Hooks, persistencia en **Cloud Firestore**, gestión de estado modular con **Context API** y alojamiento remoto de imágenes en **ImgBB**.

## 🚀 Demo e Instalación

* 🌐 **Deploy en Vivo:** [TechStore en Netlify](https://react-js-talentotech.netlify.app/)

* 💻 **Repositorio Oficial:** [GitHub - TechStore](https://github.com/SilJavJor/techstore-app-pre-entrega)

## 🛠️ Tecnologías Utilizadas

| Tecnología | Descripción / Rol en el Proyecto | 
| ----- | ----- | 
|  **React.js** | Librería principal basada en componentes y Custom Hooks (`use*Page`) para separar la lógica de la vista. | 
|  **Vite** | Bundler y servidor de desarrollo ultra rápido con soporte nativo para ES Modules y variables de entorno. | 
|  **Firebase / Firestore** | Base de datos NoSQL en la nube para almacenamiento y sincronización CRUD de Productos, Categorías, Marcas, Cupones y Equipo. | 
|  **JavaScript (ES6+)** | Lógica asíncrona (`async/await`, `fetch`, `writeBatch`), validaciones y manejo de estado. | 
|  **HTML5 / JSX** | Estructura semántica de componentes con validación nativa personalizada (`setCustomValidity`). | 
|  **CSS Modules** | Estilado encapsulado por componente (`*.module.css`) con estética oscura (`#1a1a1a`) y acentos turquesa (`#8de2d6`). | 
|  **React Bootstrap** | Sistema Grid responsivo, tablas administrativas, formularios y componentes de interfaz. | 
|  **ImgBB API** | Servicio en la nube utilizado para la subida asíncrona de imágenes de productos, marcas, categorías, cupones y perfiles vía `FormData`. | 

## 📦 Arquitectura del Proyecto

```text
public/
└── data/
    ├── brands/brands.json          # Datos base (Seed) para Marcas
    ├── categories/categories.json  # Datos base (Seed) para Categorías
    ├── cupons/cupons.json          # Datos base (Seed) para Cupones
    ├── products/products.json      # Datos base (Seed) para Productos
    └── team/team.json              # Datos base (Seed) para Integrantes

src/
├── assets/                         # Recursos estáticos (Logos e imágenes globales)
├── components/                     # Componentes reutilizables de UI y Catálogo
│   ├── Item/                       # Tarjeta individual de producto
│   ├── ItemList/                   # Mapeo y grilla de catálogo
│   ├── NavBar/                     # Navegación principal y Widget del Carrito
│   └── UI/                         # CustomFileInput, iconos SVG vectoriales, etc.
├── context/                        # Sub-contextos independientes con Context API
│   ├── Brands/BrandsContext.jsx
│   ├── CartContext/
│   ├── Categories/CategoriesContext.jsx
│   ├── Cupons/CuponsContext.jsx
│   └── Teams/TeamsContext.jsx
├── firebase/
│   └── config.js                   # Inicialización de Firebase App y Firestore
├── pages/                          # Vistas y paneles administrativos (JSX + use*Hook.js + CSS Module)
│   ├── HomeForm/                   # Inicio con Productos Destacados
│   ├── ProductDetail/              # Vista detallada de producto
│   ├── OurTeam/                    # Sección pública "Nosotros"
│   ├── BrandsPage/                 # Listado y administración de Marcas
│   ├── AddBrandPage/               # Alta de Marcas
│   ├── EditBrandPage/              # Edición de Marcas
│   ├── CategoriesPage/             # Listado y administración de Categorías
│   ├── AddCategoryPage/            # Alta de Categorías
│   ├── EditCategoryPage/           # Edición de Categorías
│   ├── CuponsPage/                 # Listado y administración de Cupones
│   ├── AddCuponPage/               # Alta de Cupones
│   ├── EditCuponPage/              # Edición de Cupones
│   ├── TeamsPage/                  # Listado y administración de Integrantes del Equipo
│   ├── AddTeamPage/                # Alta de Integrantes del Equipo
│   ├── EditTeamPage/               # Edición de Integrantes del Equipo
│   └── Modal/                      # Modales reutilizables de confirmación y feedback
├── services/                       # Capa de acceso a datos en Firestore
│   ├── ApiServiceBrands/apiServiceBrands.js
│   ├── ApiServiceCategories/apiServiceCategories.js
│   ├── ApiServiceCupons/apiServiceCupons.js
│   └── ApiServiceTeams/apiServiceTeams.js
├── styles/                         # Estilos globales compartidos (Forms, Inputs, Titles, Buttons)
└── App.jsx                         # Definición de Rutas (React Router DOM)
```

## ⚡ Características Principales

### 1. Persistencia en Cloud Firestore y Sub-Contextos Modulares

* Cada entidad (**Marcas**, **Categorías**, **Cupones**, **Integrantes del Equipo** y **Productos**) cuenta con su propio servicio en `src/services/` y contexto dedicado en `src/context/`.

* Sincronización inmediata en memoria tras cada alta, edición, baja lógica o restauración sin necesidad de recargar la página.

### 2. Paneles Administrativos Completos (ABM + Mantenimiento)

* **Listados con Filtros y Búsqueda en Tiempo Real:** Filtrado por estado (**Activos**, **Inactivos**, **Todos**) y barra de búsqueda instantánea.

* **Borrado Lógico y Físico:** Soporte para baja lógica (`active = false`, `deleted = 1`, `deletedAt`), restauración (`active = true`, `deleted = 0`) y eliminación definitiva de Firestore.

* **Herramientas Seed y Limpieza Masiva:** Carga inicial automatizada (`writeBatch`) desde `/public/data/**/*.json`, reinicio de colecciones y vaciado controlado desde la interfaz.

* **Formularios Desacoplados:** Vistas dedicadas de Alta (`Add*Page`) y Edición (`Edit*Page`) con autogeneración de slugs, detección de duplicados y protección de identificadores internos.

### 3. Carrito de Compras (`CartContext`)

* Agregado flexible desde **Productos Destacados**, **Catálogo General** y **Vista Detallada**.

* Cálculo automático de la cantidad acumulada (`totalQuantity`) e importe total en pesos (`totalPrice`).

* Prevención de duplicados con suma automática de unidades para productos existentes.

### 4. Carga Remota de Imágenes con ImgBB

* Integración vía `FormData` mediante peticiones HTTP `POST` a la API v1 de ImgBB desde formularios de alta y edición, con vista previa de imágenes actuales y soporte alternativo para URLs directas.

## ⚙️ Configuración del Entorno Local

1. **Clonar el repositorio:**

   ```bash
   git clone https://github.com/SilJavJor/techstore-app-pre-entrega.git
   cd techstore-app-pre-entrega
   ```

2. **Instalar dependencias:**

   ```bash
   npm install
   ```

3. **Configurar Variables de Entorno (`.env`):**
   Creá un archivo `.env` en la raíz del proyecto con tus credenciales de **ImgBB** y **Firebase**:

   ```env
   VITE_IMGBB_API_KEY=tu_api_key_de_imgbb

   VITE_FIREBASE_API_KEY=tu_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=tu_project_id
   VITE_FIREBASE_STORAGE_BUCKET=tu_proyecto.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
   VITE_FIREBASE_APP_ID=tu_app_id
   ```

4. **Iniciar el servidor de desarrollo:**

   ```bash
   npm run dev
   ```

## 👤 Autor

* **Silvio Jorda** - *Desarrollador React & Estudiante de Software*

* GitHub: [GitHub - Silvio Jorda](https://github.com/SilJavJor)

*TechStore - Proyecto desarrollado en el marco de la cursada de React JS.*