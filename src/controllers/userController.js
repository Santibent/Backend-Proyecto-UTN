const { executeQuery } = require('../config/database');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');

// Registrar nuevo usuario
const registerUser = async (req, res) => {
    try {
        const { nombre, email, password, role = 'user' } = req.body;

        // Validaciones básicas
        if (!nombre || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Nombre, email y password son requeridos'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener al menos 6 caracteres'
            });
        }

        // Verificar si el email ya existe
        const existingUser = await executeQuery(
            'SELECT id FROM usuarios WHERE email = ?',
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'El email ya está registrado'
            });
        }

        // Hashear contraseña
        const hashedPassword = await hashPassword(password);

        // Crear usuario
        const result = await executeQuery(
            'INSERT INTO usuarios (nombre, email, password, role) VALUES (?, ?, ?, ?)',
            [nombre, email, hashedPassword, role]
        );

        res.status(201).json({
            success: true,
            message: 'Usuario creado exitosamente',
            data: {
                id: result.insertId,
                nombre,
                email,
                role
            }
        });

    } catch (error) {
        console.error('Error al registrar usuario:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Login de usuario
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validaciones básicas
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email y password son requeridos'
            });
        }

        // Buscar usuario
        const users = await executeQuery(
            'SELECT id, nombre, email, password, role FROM usuarios WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }

        const user = users[0];

        // Verificar contraseña
        const isPasswordValid = await comparePassword(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }

        // Generar token
        const token = generateToken({
            userId: user.id,
            email: user.email,
            role: user.role
        });

        res.json({
            success: true,
            message: 'Login exitoso',
            data: {
                user: {
                    id: user.id,
                    nombre: user.nombre,
                    email: user.email,
                    role: user.role
                },
                token
            }
        });

    } catch (error) {
        console.error('Error al hacer login:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener todos los usuarios (solo superAdmin)
const getAllUsers = async (req, res) => {
    try {
        const query = `
            SELECT 
                u.id,
                u.nombre,
                u.email,
                u.role,
                u.fecha_creacion,
                COUNT(p.id) as total_pedidos
            FROM usuarios u
            LEFT JOIN pedidos p ON u.id = p.usuario_id
            GROUP BY u.id, u.nombre, u.email, u.role, u.fecha_creacion
            ORDER BY u.fecha_creacion DESC
        `;

        const users = await executeQuery(query);

        res.json({
            success: true,
            message: 'Usuarios obtenidos exitosamente',
            data: users
        });

    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener perfil del usuario actual
const getProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const query = `
            SELECT 
                u.id,
                u.nombre,
                u.email,
                u.role,
                u.fecha_creacion,
                COUNT(p.id) as total_pedidos
            FROM usuarios u
            LEFT JOIN pedidos p ON u.id = p.usuario_id
            WHERE u.id = ?
            GROUP BY u.id, u.nombre, u.email, u.role, u.fecha_creacion
        `;

        const users = await executeQuery(query, [userId]);

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.json({
            success: true,
            message: 'Perfil obtenido exitosamente',
            data: users[0]
        });

    } catch (error) {
        console.error('Error al obtener perfil:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Eliminar usuario (solo superAdmin)
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que no se elimine a sí mismo
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'No puedes eliminarte a ti mismo'
            });
        }

        // Verificar si el usuario existe
        const existingUser = await executeQuery(
            'SELECT id FROM usuarios WHERE id = ?',
            [id]
        );

        if (existingUser.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        // Eliminar usuario (CASCADE eliminará sus pedidos)
        await executeQuery('DELETE FROM usuarios WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Usuario eliminado exitosamente'
        });

    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    getAllUsers,
    getProfile,
    deleteUser
};