# TechStock Cloud

Aplicación web para la gestión de inventario de componentes de computadora. El sistema permite administrar un catálogo de productos, controlar existencias y registrar entradas y salidas de almacén sobre una base de datos MongoDB Atlas.

Proyecto desarrollado para la asignatura de Bases de Datos en la Nube.

## Funcionalidades

- Catálogo de componentes con búsqueda por nombre, SKU o marca y filtro por categoría.
- Registro, edición y eliminación de productos.
- Control de stock actual y stock mínimo por producto.
- Identificación visual de productos con existencias por debajo del mínimo.
- Registro de movimientos de entrada y salida con actualización automática del stock.
- Historial cronológico de movimientos.
- Persistencia de datos en MongoDB Atlas.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Frontend | Angular 22, TypeScript, CSS |
| Backend | Node.js, Express 5 |
| Base de datos | MongoDB Atlas, Mongoose 9 |
| Configuración | dotenv |
| Comunicación | API REST, JSON, CORS |

## Estructura del repositorio

```text
techstock-cloud/
├── backend/
│   ├── server.js          # API REST y modelos de datos
│   ├── package.json
│   └── .env               # Variables locales (no se versiona)
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── app.ts
│   │   │   ├── app.html
│   │   │   ├── app.css
│   │   │   └── services/
│   │   │       └── inventario.service.ts
│   │   └── ...
│   ├── package.json
│   └── angular.json
├── .gitignore
└── README.md
```

## Requisitos previos

- Node.js 22.22.3 o superior y npm.
- Una cuenta de MongoDB Atlas con un clúster disponible.
- Una base de datos y un usuario con permisos de lectura y escritura.

## Configuración del backend

El backend lee la configuración desde variables de entorno. Cree el archivo `backend/.env` a partir de la siguiente plantilla y sustituya los valores por los de su propio entorno:

```env
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>/<base_de_datos>?retryWrites=true&w=majority
```

Descripción de las variables:

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto del servidor HTTP | `3000` |
| `MONGODB_URI` | Cadena de conexión a MongoDB Atlas | Sin valor por defecto |

El archivo `.env` está incluido en `.gitignore`. No debe versionarse ni compartirse. La aplicación no contiene credenciales en el código fuente.

## Instalación y ejecución

### Backend

```bash
cd backend
npm install
node server.js
```

La API queda disponible en `http://localhost:3000`. La conexión con MongoDB Atlas se establece al iniciar el proceso.

### Frontend

```bash
cd frontend
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200`.

El cliente consume la API en `http://localhost:3000/api`. La dirección está definida en `frontend/src/app/services/inventario.service.ts` y debe ajustarse si el backend se despliega en otro host o puerto.

## API REST

### Productos

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/productos` | Lista productos. Admite los parámetros opcionales `categoria` y `buscar`. |
| `POST` | `/api/productos` | Registra un producto. El SKU debe ser único. |
| `PUT` | `/api/productos/:id` | Actualiza un producto existente. |
| `DELETE` | `/api/productos/:id` | Elimina un producto. |

### Movimientos

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/movimientos` | Devuelve el historial de movimientos, ordenado por fecha descendente. |
| `POST` | `/api/movimientos` | Registra una entrada o salida y actualiza el stock del producto. |

Ejemplo de solicitud para registrar un movimiento:

```json
{
  "productoSku": "GPU-ASUS-4070",
  "tipo": "SALIDA",
  "cantidad": 2,
  "motivo": "Venta en mostrador"
}
```

## Modelo de datos

### Colección `productos`

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `sku` | String | Identificador único del producto |
| `nombre` | String | Nombre del componente |
| `marca` | String | Fabricante o marca |
| `categoria` | String | Categoría del componente |
| `precioCompra` | Number | Precio de compra |
| `precioVenta` | Number | Precio de venta |
| `stock` | Number | Existencias actuales |
| `stockMinimo` | Number | Umbral mínimo de existencias |
| `activo` | Boolean | Estado del producto en el catálogo |

### Colección `movimientos`

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `productoSku` | String | SKU del producto afectado |
| `productoNombre` | String | Nombre del producto al momento del movimiento |
| `tipo` | String | `ENTRADA` o `SALIDA` |
| `cantidad` | Number | Unidades movidas |
| `motivo` | String | Motivo del movimiento |
| `fecha` | Date | Fecha y hora de registro |

## Seguridad

- Las credenciales de MongoDB Atlas se administran únicamente mediante variables de entorno.
- El archivo `.env` no se versiona. Si se compartió o se subió por error, debe rotarse la contraseña del usuario de base de datos y eliminarse del historial de Git.
- Se recomienda crear un usuario de base de datos con permisos limitados a la base de datos del proyecto.
- En MongoDB Atlas deben configurarse listas de acceso de red restringidas y conexiones cifradas.
- La API no incorpora autenticación ni autorización; está planteada para un entorno académico y de desarrollo local. Antes de un despliegue público debe añadirse control de acceso.
