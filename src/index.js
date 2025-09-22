const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Importar configuración de base de datos
const { testConnection } = require('./config/database');

// Importar rutas con manejo de errores
let userRoutes, productRoutes, orderRoutes;

try {
    userRoutes = require('./routes/userRoutes');
    console.log('✅ userRoutes cargadas correctamente');
} catch (error) {
    console.error('❌ Error cargando userRoutes:', error.message);
    process.exit(1);
}

try {
    productRoutes = require('./routes/productRoutes');
    console.log('✅ productRoutes cargadas correctamente');
} catch (error) {
    console.error('❌ Error cargando productRoutes:', error.message);
    process.exit(1);
}

try {
    orderRoutes = require('./routes/orderRoutes');
    console.log('✅ orderRoutes cargadas correctamente');
} catch (error) {
    console.error('❌ Error cargando orderRoutes:', error.message);
    process.exit(1);
}

// Crear instancia de Express
const app = express();

// Configuración de seguridad
app.use(helmet());

// Configuración de CORS
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? ['https://tudominio.com'] 
        : ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo 100 requests por IP
    message: {
        success: false,
        message: 'Demasiadas solicitudes. Intenta nuevamente en 15 minutos.'
    }
});

app.use('/api/', limiter);

// Middleware para parsing JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Middleware de logging
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`${timestamp} - ${req.method} ${req.originalUrl} - IP: ${req.ip}`);
    next();
});

// Rutas principales con logging
app.use('/api/usuarios', (req, res, next) => {
    console.log(`🔄 Ruta usuarios: ${req.method} ${req.originalUrl}`);
    next();
}, userRoutes);

app.use('/api/productos', (req, res, next) => {
    console.log(`🔄 Ruta productos: ${req.method} ${req.originalUrl}`);
    next();
}, productRoutes);

app.use('/api/pedidos', (req, res, next) => {
    console.log(`🔄 Ruta pedidos: ${req.method} ${req.originalUrl}`);
    next();
}, orderRoutes);

// Ruta de healthcheck
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Servidor funcionando correctamente',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV
    });
});

// Ruta raíz
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'API UTN Examen - Sistema de Gestión',
        version: '1.0.0',
        endpoints: {
            usuarios: '/api/usuarios',
            productos: '/api/productos',
            pedidos: '/api/pedidos',
            health: '/api/health'
        },
        documentation: {
            usuarios: {
                'POST /api/usuarios/register': 'Registrar nuevo usuario',
                'POST /api/usuarios/login': 'Iniciar sesión',
                'GET /api/usuarios/profile': 'Obtener perfil (requiere auth)',
                'GET /api/usuarios/all': 'Listar todos los usuarios (superAdmin)',
                'DELETE /api/usuarios/:id': 'Eliminar usuario (superAdmin)'
            },
            productos: {
                'GET /api/productos': 'Listar productos',
                'GET /api/productos/:id': 'Obtener producto por ID',
                'POST /api/productos': 'Crear producto (admin/superAdmin)',
                'PUT /api/productos/:id': 'Actualizar producto (admin/superAdmin)',
                'DELETE /api/productos/:id': 'Eliminar producto (admin/superAdmin)',
                'GET /api/productos/categories': 'Obtener categorías'
            },
            pedidos: {
                'POST /api/pedidos': 'Crear pedido (usuarios auth)',
                'GET /api/pedidos/my-orders': 'Mis pedidos (usuarios auth)',
                'GET /api/pedidos/all': 'Todos los pedidos (admin/superAdmin)',
                'GET /api/pedidos/:id': 'Detalle de pedido',
                'PUT /api/pedidos/:id/status': 'Actualizar estado (admin/superAdmin)',
                'GET /api/pedidos/report': 'Reporte de pedidos (admin/superAdmin)'
            }
        }
    });
});

// Middleware para rutas no encontradas
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada',
        path: req.originalUrl
    });
});

// Middleware global de manejo de errores
app.use((error, req, res, next) => {
    console.error('Error no manejado:', error);
    
    res.status(error.status || 500).json({
        success: false,
        message: process.env.NODE_ENV === 'production' 
            ? 'Error interno del servidor'
            : error.message,
        ...(process.env.NODE_ENV !== 'production' && { stack: error.stack })
    });
});

// Configuración del puerto
const PORT = process.env.PORT || 3000;

// Función para iniciar el servidor
const startServer = async () => {
    try {
        // Probar conexión a la base de datos
        const dbConnected = await testConnection();
        
        if (!dbConnected) {
            console.error('❌ No se pudo conectar a la base de datos. Cerrando aplicación...');
            process.exit(1);
        }

        // Iniciar servidor
        app.listen(PORT, () => {
            console.log(`
🚀 Servidor iniciado exitosamente!
📍 Puerto: ${PORT}
🌍 Entorno: ${process.env.NODE_ENV || 'development'}
📊 Base de datos: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}
🔗 URL: http://localhost:${PORT}
📚 Documentación: http://localhost:${PORT}/

🔐 Usuario por defecto:
   Email: superadmin@utn.com
   Password: admin123
   Rol: superAdmin
            `);
        });

    } catch (error) {
        console.error('❌ Error al iniciar el servidor:', error);
        process.exit(1);
    }
};

// Manejo de señales de terminación
process.on('SIGTERM', () => {
    console.log('🛑 SIGTERM recibido. Cerrando servidor...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 SIGINT recibido. Cerrando servidor...');
    process.exit(0);
});

// Manejo de errores no capturados
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception thrown:', error);
    process.exit(1);
});

// Iniciar el servidor
startServer();

module.exports = app;