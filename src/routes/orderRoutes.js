const express = require('express');
const router = express.Router();
const {
    createOrder,
    getUserOrders,
    getAllOrders,
    getOrderById,
    updateOrderStatus,
    getOrdersReport
} = require('../controllers/orderController');
const {
    authenticateToken,
    isAdminOrSuperAdmin,
    isUser
} = require('../middleware/auth');

// Rutas para usuarios (crear pedidos y ver sus propios pedidos)
router.post('/', authenticateToken, isUser, createOrder);
router.get('/my-orders', authenticateToken, isUser, getUserOrders);

// Rutas para admin y superAdmin
router.get('/all', authenticateToken, isAdminOrSuperAdmin, getAllOrders);
router.get('/report', authenticateToken, isAdminOrSuperAdmin, getOrdersReport);
router.put('/:id/status', authenticateToken, isAdminOrSuperAdmin, updateOrderStatus);

// Ruta para ver detalle de pedido específico (usuarios ven solo los suyos, admins ven todos)
router.get('/:id', authenticateToken, getOrderById);

module.exports = router;