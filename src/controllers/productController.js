const { executeQuery } = require('../config/database');

// Crear producto (admin y superAdmin)
const createProduct = async (req, res) => {
    try {
        const { nombre, descripcion, precio, stock, categoria } = req.body;

        // Validaciones básicas
        if (!nombre || !precio) {
            return res.status(400).json({
                success: false,
                message: 'Nombre y precio son requeridos'
            });
        }

        if (precio <= 0) {
            return res.status(400).json({
                success: false,
                message: 'El precio debe ser mayor a 0'
            });
        }

        if (stock < 0) {
            return res.status(400).json({
                success: false,
                message: 'El stock no puede ser negativo'
            });
        }

        // Crear producto
        const result = await executeQuery(
            'INSERT INTO productos (nombre, descripcion, precio, stock, categoria) VALUES (?, ?, ?, ?, ?)',
            [nombre, descripcion || null, precio, stock || 0, categoria || null]
        );

        // Obtener el producto creado
        const newProduct = await executeQuery(
            'SELECT * FROM productos WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Producto creado exitosamente',
            data: newProduct[0]
        });

    } catch (error) {
        console.error('Error al crear producto:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener todos los productos
const getAllProducts = async (req, res) => {
    try {
        const { categoria, limit = 50, offset = 0 } = req.query;

        let query = 'SELECT * FROM productos';
        let params = [];

        if (categoria) {
            query += ' WHERE categoria = ?';
            params.push(categoria);
        }

        query += ' ORDER BY fecha_creacion DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const products = await executeQuery(query, params);

        // Contar total de productos para paginación
        let countQuery = 'SELECT COUNT(*) as total FROM productos';
        let countParams = [];

        if (categoria) {
            countQuery += ' WHERE categoria = ?';
            countParams.push(categoria);
        }

        const totalResult = await executeQuery(countQuery, countParams);
        const total = totalResult[0].total;

        res.json({
            success: true,
            message: 'Productos obtenidos exitosamente',
            data: {
                products,
                pagination: {
                    total,
                    limit: parseInt(limit),
                    offset: parseInt(offset),
                    hasMore: (parseInt(offset) + parseInt(limit)) < total
                }
            }
        });

    } catch (error) {
        console.error('Error al obtener productos:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener producto por ID
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        const products = await executeQuery(
            'SELECT * FROM productos WHERE id = ?',
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        res.json({
            success: true,
            message: 'Producto obtenido exitosamente',
            data: products[0]
        });

    } catch (error) {
        console.error('Error al obtener producto:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Actualizar producto (admin y superAdmin)
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion, precio, stock, categoria } = req.body;

        // Verificar si el producto existe
        const existingProduct = await executeQuery(
            'SELECT * FROM productos WHERE id = ?',
            [id]
        );

        if (existingProduct.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        // Validaciones
        if (precio && precio <= 0) {
            return res.status(400).json({
                success: false,
                message: 'El precio debe ser mayor a 0'
            });
        }

        if (stock && stock < 0) {
            return res.status(400).json({
                success: false,
                message: 'El stock no puede ser negativo'
            });
        }

        // Actualizar producto
        await executeQuery(
            'UPDATE productos SET nombre = ?, descripcion = ?, precio = ?, stock = ?, categoria = ? WHERE id = ?',
            [
                nombre || existingProduct[0].nombre,
                descripcion !== undefined ? descripcion : existingProduct[0].descripcion,
                precio || existingProduct[0].precio,
                stock !== undefined ? stock : existingProduct[0].stock,
                categoria !== undefined ? categoria : existingProduct[0].categoria,
                id
            ]
        );

        // Obtener producto actualizado
        const updatedProduct = await executeQuery(
            'SELECT * FROM productos WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: 'Producto actualizado exitosamente',
            data: updatedProduct[0]
        });

    } catch (error) {
        console.error('Error al actualizar producto:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Eliminar producto (admin y superAdmin)
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar si el producto existe
        const existingProduct = await executeQuery(
            'SELECT id FROM productos WHERE id = ?',
            [id]
        );

        if (existingProduct.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        // Verificar si el producto está en pedidos activos
        const productInOrders = await executeQuery(
            'SELECT COUNT(*) as count FROM pedido_productos pp JOIN pedidos p ON pp.pedido_id = p.id WHERE pp.producto_id = ? AND p.estado != "cancelado"',
            [id]
        );

        if (productInOrders[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'No se puede eliminar el producto porque está asociado a pedidos activos'
            });
        }

        // Eliminar el producto
        await executeQuery('DELETE FROM productos WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Producto eliminado exitosamente'
        });

    } catch (error) {
        console.error('Error al eliminar producto:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

const getCategories = async (req, res) => {
    try {
        const categories = await executeQuery('SELECT DISTINCT categoria FROM productos');
        res.json({
            success: true,
            message: 'Categorías obtenidas exitosamente',
            data: categories.map(c => c.categoria)
        });
    } catch (error) {
        console.error('Error al obtener categorías:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    getCategories, // 👈 agregar acá si querés usarla
};
