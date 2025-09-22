# UTN Examen Backend - Sistema de Gestión

Sistema completo de backend para gestión de usuarios, productos y pedidos con autenticación JWT, roles diferenciados y base de datos MySQL.

## 🚀 Características

- **Autenticación JWT** con roles diferenciados (superAdmin, admin, user)
- **Gestión de usuarios** con contraseñas hasheadas (bcrypt)
- **CRUD completo de productos** (solo admin y superAdmin)
- **Sistema de pedidos** con gestión de stock automática
- **Reportes avanzados** con consultas JOIN
- **Dockerizado** para fácil despliegue
- **API RESTful** bien estructurada

## 🏗️ Arquitectura

```
src/
├── config/
│   └── database.js          # Configuración MySQL
├── controllers/
│   ├── userController.js    # Lógica de usuarios
│   ├── productController.js # Lógica de productos
│   └── orderController.js   # Lógica de pedidos
├── middleware/
│   └── auth.js             # Autenticación y autorización
├── routes/
│   ├── userRoutes.js       # Rutas de usuarios
│   ├── productRoutes.js    # Rutas de productos
│   └── orderRoutes.js      # Rutas de pedidos
├── utils/
│   └── auth.js             # Utilidades JWT y bcrypt
└── index.js                # Servidor principal
```

## 📋 Prerrequisitos

- Node.js 18+ [Descargar](https://nodejs.org/)
- Docker Desktop [Descargar](https://www.docker.com/products/docker-desktop/)
- Git [Descargar](https://git-scm.com/)

## ⚡ Instalación Rápida

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/utn-examen-backend.git
cd utn-examen-backend
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Levantar base de datos con Docker
```bash
docker-compose up -d
```
Esto iniciará MySQL en el puerto 3309 con la base de datos `UTNExamen` ya configurada.

### 4. Iniciar servidor
```bash
npm run dev
```

El servidor estará disponible en `http://localhost:3000`

## 🐳 Docker

### Levantar solo la base de datos
```bash
docker-compose up -d
```

### Ver logs de la base de datos
```bash
docker-compose logs -f mysql
```

### Detener servicios
```bash
docker-compose down
```

## 🗄️ Base de Datos

### Estructura
- **usuarios**: Gestión de usuarios con roles
- **productos**: Catálogo de productos
- **pedidos**: Órdenes de compra
- **pedido_productos**: Relación many-to-many entre pedidos y productos

### Datos Iniciales
El sistema incluye:
- **SuperAdmin por defecto**:
  - Email: `superadmin@utn.com`
  - Password: `admin123` (debe cambiarse en producción)
- **Productos de ejemplo** para testing

## 🔐 Autenticación y Roles

### Roles del Sistema
- **superAdmin**: Control total (crear/eliminar usuarios, gestionar productos y pedidos)
- **admin**: Gestionar productos y pedidos
- **user**: Solo crear pedidos

### Headers de Autenticación
```javascript
Authorization: Bearer <tu-jwt-token>
```

## 📚 API Endpoints

### 🧑‍💻 Usuarios (`/api/usuarios`)

| Método | Endpoint | Descripción | Rol Requerido |
|--------|----------|-------------|---------------|
| POST | `/register` | Registrar usuario | Público |
| POST | `/login` | Iniciar sesión | Público |
| GET | `/profile` | Ver perfil | Autenticado |
| GET | `/all` | Listar todos los usuarios | superAdmin |
| DELETE | `/:id` | Eliminar usuario | superAdmin |

#### Ejemplo de registro:
```javascript
POST /api/usuarios/register
{
  "nombre": "Juan Pérez",
  "email": "juan@email.com",
  "password": "123456",
  "role": "user"
}
```

#### Ejemplo de login:
```javascript
POST /api/usuarios/login
{
  "email": "juan@email.com",
  "password": "123456"
}
```

### 🛍️ Productos (`/api/productos`)

| Método | Endpoint | Descripción | Rol Requerido |
|--------|----------|-------------|---------------|
| GET | `/` | Listar productos | Público |
| GET | `/:id` | Ver producto | Público |
| GET | `/categories` | Ver categorías | Público |
| POST | `/` | Crear producto | admin/superAdmin |
| PUT | `/:id` | Actualizar producto | admin/superAdmin |
| DELETE | `/:id` | Eliminar producto | admin/superAdmin |

#### Ejemplo crear producto:
```javascript
POST /api/productos
{
  "nombre": "iPhone 15",
  "descripcion": "Último modelo de iPhone",
  "precio": 150000,
  "stock": 10,
  "categoria": "Smartphones"
}
```

### 🛒 Pedidos (`/api/pedidos`)

| Método | Endpoint | Descripción | Rol Requerido |
|--------|----------|-------------|---------------|
| POST | `/` | Crear pedido | user+ |
| GET | `/my-orders` | Mis pedidos | user+ |
| GET | `/all` | Todos los pedidos | admin/superAdmin |
| GET | `/:id` | Detalle pedido | Según rol |
| PUT | `/:id/status` | Cambiar estado | admin/superAdmin |
| GET | `/report` | Reporte | admin/superAdmin |

#### Ejemplo crear pedido:
```javascript
POST /api/pedidos
{
  "productos": [
    {
      "producto_id": 1,
      "cantidad": 2
    },
    {
      "producto_id": 3,
      "cantidad": 1
    }
  ]
}
```

## 📊 Reportes Disponibles

### 1. Usuarios con cantidad de pedidos
```javascript
GET /api/usuarios/all
```

### 2. Reporte completo de pedidos
```javascript
GET /api/pedidos/report?fechaInicio=2024-01-01&fechaFin=2024-12-31
```

## 🧪 Testing de la API

### 1. Registrar un usuario admin
```bash
curl -X POST http://localhost:3000/api/usuarios/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Admin User",
    "email": "admin@test.com",
    "password": "admin123",
    "role": "admin"
  }'
```

### 2. Hacer login
```bash
curl -X POST http://localhost:3000/api/usuarios/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "admin123"
  }'
```

### 3. Crear un producto (usar el token del login)
```bash
curl -X POST http://localhost:3000/api/productos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{
    "nombre": "Producto Test",
    "precio": 1000,
    "stock": 5
  }'
```

## 🔒 Variables de Entorno

Archivo `.env`:
```env
PORT=3000
DB_HOST=localhost
DB_PORT=3309
DB_USER=admin
DB_PASSWORD=adminpassword
DB_NAME=UTNExamen
JWT_SECRET=tu_clave_secreta_super_segura_aqui_12345
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=10
```

## 🚀 Despliegue en Producción

### 1. Configurar variables de entorno
```bash
NODE_ENV=production
JWT_SECRET=clave_super_segura_para_produccion
DB_HOST=tu-servidor-mysql
```

### 2. Instalar dependencias de producción
```bash
npm ci --only=production
```

### 3. Iniciar servidor
```bash
npm start
```

## 🛠️ Scripts Disponibles

```bash
npm run dev    # Desarrollo con nodemon
npm start      # Producción
npm test       # Tests (por implementar)
```

## ❌ Solución de Problemas

### Error: "Cannot connect to MySQL"
1. Verificar que Docker esté corriendo
2. Ejecutar: `docker-compose up -d`
3. Verificar puerto 3309: `netstat -an | grep 3309`

### Error: "JWT token invalid"
1. Verificar que el token esté en el header `Authorization: Bearer <token>`
2. Verificar que el token no haya expirado
3. Hacer login nuevamente para obtener token fresco

### Error: "Permission denied"
1. Verificar que el usuario tenga el rol correcto
2. Consultar la tabla de endpoints para ver roles requeridos

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 👥 Autor

**Tu Nombre** - [GitHub](https://github.com/tu-usuario)

## 🙏 Reconocimientos

- Universidad Tecnológica Nacional
- Express.js
- MySQL
- JWT
- bcryptjs#   B a c k e n d - U T N  
 