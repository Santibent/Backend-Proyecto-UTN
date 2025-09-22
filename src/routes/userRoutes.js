const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    getAllUsers,
    getProfile,
    deleteUser
} = require('../controllers/userController');
const {
    authenticateToken,
    isSuperAdmin
} = require('../middleware/auth');

// Rutas públicas (sin autenticación)
router.post('/register', registerUser);
router.post('/login', loginUser);

// Rutas protegidas (requieren autenticación)
router.get('/profile', authenticateToken, getProfile);

// Rutas para superAdmin solamente
router.get('/all', authenticateToken, isSuperAdmin, getAllUsers);
router.delete('/:id', authenticateToken, isSuperAdmin, deleteUser);

module.exports = router;