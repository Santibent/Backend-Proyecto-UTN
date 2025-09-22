const express = require('express');
const router = express.Router();
const {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    getCategories
} = require('../controllers/productController');
const {
    authenticateToken,
    isAdminOrSuperAdmin
} = require('../middleware/auth');

// Rutas públicas (cualquiera puede ver productos)
router.get('/', getAllProducts);
router.get('/categories', getCategories);
router.get('/:id', getProductById);

// Rutas protegidas para admin y superAdmin
router.post('/', authenticateToken, isAdminOrSuperAdmin, createProduct);
router.put('/:id', authenticateToken, isAdminOrSuperAdmin, updateProduct);
router.delete('/:id', authenticateToken, isAdminOrSuperAdmin, deleteProduct);

module.exports = router;