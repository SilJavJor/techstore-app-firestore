# <img src="https://api.iconify.design/mdi:lightning-bolt.svg?color=%238DE2D6" width="32" alt="TechStore" /> TechStore - E-Commerce de Tecnología

**TechStore** es una plataforma de comercio electrónico orientada a la venta de hardware, periféricos y equipamiento tecnológico. Desarrollada como una **Single Page Application (SPA)** responsiva en **React**, cuenta con arquitectura desacoplada mediante Custom Hooks (`use*Page`), persistencia y CRUD completo en **Cloud Firestore**, autenticación y control de roles con **Firebase Authentication**, gestión de estado modular con **Context API** y carga de imágenes vía **ImgBB API** o rutas locales/URLs.

## 🚀 Demo y Repositorio

* 🌐 **Deploy en Vivo (Vercel):** [TechStore en Vercel](https://techstore-app.vercel.app/)
* 💻 **Repositorio Oficial (GitHub):** [GitHub - TechStore](https://github.com/SilJavJor/techstore-app-firestore)

## 🛠️ Tecnologías Utilizadas

| Tecnología | Rol en el Proyecto |
| :--- | :--- |
| **React.js** | Librería principal basada en componentes funcionales y Custom Hooks (`use*Page`) para separar la lógica de negocio de la interfaz. |
| **Vite** | Bundler y servidor de desarrollo rápido con soporte nativo para ES Modules y variables de entorno (`import.meta.env`). |
| **React Router DOM** | Navegación SPA, rutas dinámicas (`/edit-product/:id`, detalle de producto) y protección de rutas privadas según autenticación y rol. |
| **Firebase Authentication** | Registro e inicio de sesión de usuarios, persistencia de sesión (`onAuthStateChanged`) y cierre de sesión seguro. |
| **Cloud Firestore** | Base de datos NoSQL en tiempo real para el CRUD completo de **Productos**, **Categorías**, **Marcas**, **Cupones**, **Equipo** y **Usuarios**. |
| **Context API** | Gestión de estado global modular mediante contextos independientes (`Auth`, `Products`, `Categories`, `Brands`, `Cupons`, `Teams`, `Users`, `Cart`, `Favorites`). |
| **React Bootstrap & Bootstrap 5** | Sistema de grillas responsivo (`Flexbox` / `Grid`), tablas administrativas, formularios y componentes adaptables a móviles. |
| **CSS Modules** | Estilado encapsulado por componente (`*.module.css`) con estética oscura (`#1a1a1a`) y acentos turquesa (`#8de2d6`). |
| **ImgBB API** | Servicio externo utilizado para la subida asíncrona de imágenes mediante `FormData`, complementado con soporte para URLs directas y rutas locales. |

## 📦 Arquitectura del Proyecto

```text
public/
└── data/
    ├── brands/brands.json          # Datos base (Seed) para Marcas
    ├── categories/categories.json  # Datos base (Seed) para Categorías
    ├── cupons/cupons.json          # Datos base (Seed) para Cupones
    ├── products/products.json      # Datos base (Seed) para Productos
    ├── team/team.json              # Datos base (Seed) para Integrantes del Equipo
    └── users/users.json            # Datos base (Seed) para Usuarios

src/
├── assets/                         # Recursos estáticos e imágenes locales
├── components/                     # Componentes reutilizables de UI y Catálogo
│   ├── CartWidget/                 # Indicador de unidades en el carrito
│   ├── Header/                     # Cabecera responsiva con control de sesión
│   ├── Item/                       # Tarjeta individual de producto con validación de stock
│   ├── ItemList/                   # Grilla responsiva de productos
│   ├── ItemListContainer/          # Contenedor de catálogo (filtro oferta: true / todos)
│   ├── NavBar/                     # Barra de navegación principal y menú de administración
│   └── UI/                         # CustomFileInput e iconos SVG vectoriales
├── context/                        # Sub-contextos independientes con Context API
│   ├── Authentication/AuthContext.jsx
│   ├── Brands/BrandsContext.jsx
│   ├── Cart/CartContext.jsx
│   ├── Categories/CategoriesContext.jsx
│   ├── Cupons/CuponsContext.jsx
│   ├── Favorites/FavoritesContext.jsx
│   ├── Products/ProductsContext.jsx
│   ├── Teams/TeamsContext.jsx
│   └── Users/UsersContext.jsx
├── firebase/
│   └── config.js                   # Inicialización de Firebase App, Auth y Firestore
├── pages/                          # Vistas públicas, autenticación y paneles ABML
│   ├── HomeForm/                   # Inicio con Productos en Oferta (oferta: true)
│   ├── ProductsCatalog/            # Catálogo completo de Productos
│   ├── ProductDetail/              # Vista detallada de producto
│   ├── OurTeam/                    # Sección pública "Nosotros" (lectura desde Firestore)
│   ├── Login/                      # Inicio de sesión con Firebase Auth
│   ├── Register/                   # Registro de nuevos usuarios en Auth y Firestore
│   ├── Cart/                       # Vista de carrito de compras
│   ├── ProductsPage/               # Listado y administración de Productos
│   ├── AddProductPage/             # Alta de Productos
│   ├── EditProductPage/            # Edición de Productos
│   ├── CategoriesPage/             # Listado y administración de Categorías
│   ├── AddCategoryPage/            # Alta de Categorías
│   ├── EditCategoryPage/           # Edición de Categorías
│   ├── BrandsPage/                 # Listado y administración de Marcas
│   ├── AddBrandPage/               # Alta de Marcas
│   ├── EditBrandPage/              # Edición de Marcas
│   ├── CuponsPage/                 # Listado y administración de Cupones
│   ├── AddCuponPage/               # Alta de Cupones
│   ├── EditCuponPage/              # Edición de Cupones
│   ├── TeamsPage/                  # Listado y administración de Equipo
│   ├── AddTeamPage/                # Alta de Integrantes del Equipo
│   ├── EditTeamPage/               # Edición de Integrantes del Equipo
│   ├── UsersPage/                  # Listado y administración de Usuarios
│   ├── AddUserPage/                # Alta de Usuarios
│   ├── EditUserPage/               # Edición de Usuarios
│   ├── MsgBtnAccept/               # Modal reutilizable informativo
│   └── MsgBtnAcceptCancel/         # Modal reutilizable de confirmación
├── services/                       # Capa de acceso a datos en Firestore e ImgBB
│   ├── ApiServiceBrands/
│   ├── ApiServiceCategories/
│   ├── ApiServiceCupons/
│   ├── ApiServiceImgBB/
│   ├── ApiServiceProducts/
│   ├── ApiServiceTeams/
│   └── ApiServiceUsers/
├── styles/                         # Estilos globales compartidos (Forms, Inputs, Titles, Buttons)
└── App.jsx                         # Definición de Rutas públicas y protegidas
```

## <img src="https://api.iconify.design/mdi:lightning-bolt.svg?color=%238DE2D6" width="24" alt="" /> Funcionalidades Principales

### 1. Autenticación, Roles y Rutas Protegidas (`AuthContext`)

* Registro e inicio de sesión integrados con **Firebase Authentication** y sincronización de perfil en la colección `users` de Firestore.
* Control de estado de usuario (`active`, `deleted`) y diferenciación de roles (`admin` / `user`).
* Protección de rutas administrativas y de perfil para usuarios no autenticados o sin permisos.
* Sincronización automática de **Carrito** y **Favoritos** en Firestore al cerrar sesión.

### 2. Catálogo, Ofertas y Control de Stock (`ProductsContext`)

* **Inicio (`Home`):** Filtrado automático de productos destacados mediante `oferta === true` a través de `ItemListContainer`.
* **Catálogo (`Productos`):** Listado completo de productos activos con búsqueda y filtros.
* **Validaciones de negocio:** Control de nombre obligatorio, precio mayor a `$ 0`, stock no negativo y límite de compra `cantidad <= stock`.

### 3. Carrito de Compras y Favoritos (`CartContext` / `FavoritesContext`)

* Agregado de productos desde tarjetas y vista de detalle respetando el stock disponible.
* Incremento/decremento de unidades, eliminación individual de ítems y vaciado completo del carrito.
* Cálculo automático de unidades totales (`totalQuantity`) e importe total en pesos (`totalPrice`).

### 4. Paneles Administrativos ABML y Herramientas Seed

* **CRUD completo en Firestore:** Alta, edición, baja lógica (`active = false`, `deleted = 1`), restauración y borrado físico para **Productos**, **Categorías**, **Marcas**, **Cupones**, **Equipo** y **Usuarios**.
* **Filtros y búsqueda instantánea:** Pestañas por estado (**Activos**, **Inactivos**, **Todos**) y buscador en tiempo real.
* **Carga masiva (Seed) y reinicio:** Importación automatizada desde `/public/data/**/*.json` mediante `writeBatch`.
* **Gestión flexible de imágenes:** Subida remota a **ImgBB**, URLs externas (`https://...`) o rutas locales (`../../images/...`) con vista previa.

## ⚙️ Instalación y Configuración de Firebase

### 1. Clonar el repositorio e instalar dependencias

```bash
git clone [https://github.com/SilJavJor/techstore-app-firestore.git](https://github.com/SilJavJor/techstore-app-firestore.git)
cd techstore-app-firestore
npm install
```

Si necesitás instalar o actualizar explícitamente el SDK oficial de **Firebase** en el proyecto:

```bash
npm install firebase
```

### 2. Configurar servicios en Firebase Console

1. Ingresá a [Firebase Console](https://console.firebase.google.com/) y creá o seleccioná tu proyecto.
2. En **Configuración del proyecto > Tus apps**, registrá una aplicación web (`</>`) para obtener las credenciales del SDK.
3. En **Compilación > Authentication > Sign-in method**, habilitá el proveedor **Correo electrónico/contraseña** y agregá `localhost` (y tu dominio de Vercel) en **Configuración > Dominios autorizados**.
4. En **Compilación > Firestore Database**, creá la base de datos y configurá las reglas de lectura/escritura para las colecciones `products`, `categories`, `brands`, `cupons`, `team` y `users`.

### 3. Configurar variables de entorno (`.env`)

Creá un archivo `.env` en la raíz del proyecto con las credenciales obtenidas de **Firebase** y **ImgBB**:

```env
VITE_IMGBB_API_KEY=tu_api_key_de_imgbb

VITE_FIREBASE_API_KEY=tu_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu_project_id
VITE_FIREBASE_STORAGE_BUCKET=tu_proyecto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
VITE_FIREBASE_APP_ID=tu_app_id
```

### 4. Ejecutar en entorno local y compilar

* **Servidor de desarrollo:**

  ```bash
  npm run dev
  ```

* **Compilación para producción y vista previa:**

  ```bash
  npm run build
  npm run preview
  ```

## 👤 Autor

* **Silvio Jorda** — Desarrollador Web Full Stack / React JS
* **GitHub:** [github.com/SilJavJor](https://github.com/SilJavJor)

*Proyecto final desarrollado para la cursada de React JS — Talento Tech.*