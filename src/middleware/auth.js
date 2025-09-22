const { verifyToken } = require('../utils/auth');
const { executeQuery } = require('../config/database');

// Middleware para verificar autenticación
const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Token de acceso requerido'
            });
        }

        // Verificar token
        const decoded = verifyToken(token);
        
        // Buscar usuario en la base de datos
        const query = 'SELECT id, nombre, email, role FROM usuarios WHERE id = ?';
        const users = await executeQuery(query, [decoded.userId]);

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        // Agregar información del usuario al request
        req.user = users[0];
        next();

    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Token inválido'
        });
    }
};

// Middleware para verificar roles
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Usuario no autenticado'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para acceder a este recurso'
            });
        }

        next();
    };
};

// Guards específicos para roles
const isSuperAdmin = authorizeRoles('superAdmin');
const isAdminOrSuperAdmin = authorizeRoles('admin', 'superAdmin');
const isUser = authorizeRoles('user', 'admin', 'superAdmin');

module.exports = {
    authenticateToken,
    authorizeRoles,
    isSuperAdmin,
    isAdminOrSuperAdmin,
    isUser
};