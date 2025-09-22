const { executeQuery } = require('../config/database');

// Crear pedido
const createOrder = async (req, res) => {
    const connection = await require('../config/database').pool.getConnection();
    
    try {
        await connection.beginTransaction();

        const { productos } = req.body; 
        const usuario_id = req.user.id;

        // Validaciones básicas
        if (!productos || !Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Se requiere un array de productos con al menos un elemento'
            });
        }

        let total = 0;
        const productosValidados = [];

        // Validar cada producto y calcular total
        for (const item of productos) {
            const { producto_id, cantidad } = item;

            if (!producto_id || !cantidad || cantidad <= 0) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Cada producto debe tener producto_id y cantidad válidos'
                });
            }

            // Obtener información del producto
            const [productoRows] = await connection.execute(
                'SELECT * FROM productos WHERE id = ?',
                [producto_id]
            );

            if (productoRows.length === 0) {
                await connection.rollback();
                return res.status(404).json({
                    success: false,
                    message: `Producto con ID ${producto_id} no encontrado`
                });
            }

            const producto = productoRows[0];

            // Verificar stock disponible
            if (producto.stock < cantidad) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Stock insuficiente para ${producto.nombre}. Stock disponible: ${producto.stock}`
                });
            }

            const subtotal = producto.precio * cantidad;
            total += subtotal;

            productosValidados.push({
                ...item,
                precio_unitario: producto.precio,
                subtotal,
                producto
            });
        }

        // Crear el pedido
        const [orderResult] = await connection.execute(
            'INSERT INTO pedidos (usuario_id, total) VALUES (?, ?)',
            [usuario_id, total]
        );

        const pedido_id = orderResult.insertId;

        // Insertar productos del pedido y actualizar stock
        for (const item of productosValidados) {
            // Insertar en pedido_productos
            await connection.execute(
                'INSERT INTO pedido_productos (pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)',
                [pedido_id, item.producto_id, item.cantidad, item.precio_unitario, item.subtotal]
            );

            // Actualizar stock del producto
            await connection.execute(
                'UPDATE productos SET stock = stock - ? WHERE id = ?',
                [item.cantidad, item.producto_id]
            );
        }

        await connection.commit();

        // Obtener el pedido completo creado
        const [pedidoCompleto] = await connection.execute(`
            SELECT 
                p.*,
                u.nombre as usuario_nombre,
                u.email as usuario_email
            FROM pedidos p
            JOIN usuarios u ON p.usuario_id = u.id
            WHERE p.id = ?
        `, [pedido_id]);

        const [productosPedido] = await connection.execute(`
            SELECT 
                pp.*,
                pr.nombre as producto_nombre,
                pr.descripcion as producto_descripcion
            FROM pedido_productos pp
            JOIN productos pr ON pp.producto_id = pr.id
            WHERE pp.pedido_id = ?
        `, [pedido_id]);

        connection.release();

        res.status(201).json({
            success: true,
            message: 'Pedido creado exitosamente',
            data: {
                pedido: pedidoCompleto[0],
                productos: productosPedido
            }
        });

    } catch (error) {
        await connection.rollback();
        connection.release();
        console.error('Error al crear pedido:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener pedidos del usuario actual
const getUserOrders = async (req, res) => {
    try {
        const usuario_id = req.user.id;
        const { limit = 10, offset = 0 } = req.query;

        // Obtener pedidos del usuario
        const pedidos = await executeQuery(`
            SELECT 
                p.*,
                COUNT(pp.id) as total_productos,
                SUM(pp.cantidad) as total_items
            FROM pedidos p
            LEFT JOIN pedido_productos pp ON p.id = pp.pedido_id
            WHERE p.usuario_id = ?
            GROUP BY p.id
            ORDER BY p.fecha_creacion DESC
            LIMIT ? OFFSET ?
        `, [usuario_id, parseInt(limit), parseInt(offset)]);

        // Contar total de pedidos
        const totalResult = await executeQuery(
            'SELECT COUNT(*) as total FROM pedidos WHERE usuario_id = ?',
            [usuario_id]
        );

        res.json({
            success: true,
            message: 'Pedidos obtenidos exitosamente',
            data: {
                pedidos,
                pagination: {
                    total: totalResult[0].total,
                    limit: parseInt(limit),
                    offset: parseInt(offset)
                }
            }
        });

    } catch (error) {
        console.error('Error al obtener pedidos del usuario:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener todos los pedidos (admin y superAdmin)
const getAllOrders = async (req, res) => {
    try {
        const { estado, limit = 20, offset = 0 } = req.query;

        let query = `
            SELECT 
                p.*,
                u.nombre as usuario_nombre,
                u.email as usuario_email,
                COUNT(pp.id) as total_productos,
                SUM(pp.cantidad) as total_items
            FROM pedidos p
            JOIN usuarios u ON p.usuario_id = u.id
            LEFT JOIN pedido_productos pp ON p.id = pp.pedido_id
        `;

        let params = [];

        if (estado) {
            query += ' WHERE p.estado = ?';
            params.push(estado);
        }

        query += `
            GROUP BY p.id, u.nombre, u.email
            ORDER BY p.fecha_creacion DESC
            LIMIT ? OFFSET ?
        `;

        params.push(parseInt(limit), parseInt(offset));

        const pedidos = await executeQuery(query, params);

        // Contar total
        let countQuery = 'SELECT COUNT(*) as total FROM pedidos';
        let countParams = [];

        if (estado) {
            countQuery += ' WHERE estado = ?';
            countParams.push(estado);
        }

        const totalResult = await executeQuery(countQuery, countParams);

        res.json({
            success: true,
            message: 'Pedidos obtenidos exitosamente',
            data: {
                pedidos,
                pagination: {
                    total: totalResult[0].total,
                    limit: parseInt(limit),
                    offset: parseInt(offset)
                }
            }
        });

    } catch (error) {
        console.error('Error al obtener todos los pedidos:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener detalles de un pedido específico
const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const usuario_id = req.user.id;
        const isAdmin = ['admin', 'superAdmin'].includes(req.user.role);

        // Construir query según el rol
        let query = `
            SELECT 
                p.*,
                u.nombre as usuario_nombre,
                u.email as usuario_email
            FROM pedidos p
            JOIN usuarios u ON p.usuario_id = u.id
            WHERE p.id = ?
        `;

        let params = [id];

        // Si no es admin, solo puede ver sus propios pedidos
        if (!isAdmin) {
            query += ' AND p.usuario_id = ?';
            params.push(usuario_id);
        }

        const pedidos = await executeQuery(query, params);

        if (pedidos.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pedido no encontrado'
            });
        }

        // Obtener productos del pedido
        const productos = await executeQuery(`
            SELECT 
                pp.*,
                pr.nombre as producto_nombre,
                pr.descripcion as producto_descripcion,
                pr.categoria as producto_categoria
            FROM pedido_productos pp
            JOIN productos pr ON pp.producto_id = pr.id
            WHERE pp.pedido_id = ?
        `, [id]);

        res.json({
            success: true,
            message: 'Detalle del pedido obtenido exitosamente',
            data: {
                pedido: pedidos[0],
                productos
            }
        });

    } catch (error) {
        console.error('Error al obtener detalle del pedido:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Actualizar estado del pedido (admin y superAdmin)
const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        const estadosValidos = ['pendiente', 'procesando', 'enviado', 'entregado', 'cancelado'];

        if (!estado || !estadosValidos.includes(estado)) {
            return res.status(400).json({
                success: false,
                message: `Estado inválido. Estados válidos: ${estadosValidos.join(', ')}`
            });
        }

        // Verificar si el pedido existe
        const existingOrder = await executeQuery(
            'SELECT * FROM pedidos WHERE id = ?',
            [id]
        );

        if (existingOrder.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pedido no encontrado'
            });
        }

        // Actualizar estado
        await executeQuery(
            'UPDATE pedidos SET estado = ? WHERE id = ?',
            [estado, id]
        );

        // Si se cancela el pedido, restaurar stock
        if (estado === 'cancelado' && existingOrder[0].estado !== 'cancelado') {
            const productos = await executeQuery(
                'SELECT producto_id, cantidad FROM pedido_productos WHERE pedido_id = ?',
                [id]
            );

            for (const producto of productos) {
                await executeQuery(
                    'UPDATE productos SET stock = stock + ? WHERE id = ?',
                    [producto.cantidad, producto.producto_id]
                );
            }
        }

        // Obtener pedido actualizado
        const updatedOrder = await executeQuery(
            'SELECT * FROM pedidos WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: 'Estado del pedido actualizado exitosamente',
            data: updatedOrder[0]
        });

    } catch (error) {
        console.error('Error al actualizar estado del pedido:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Reporte: Pedidos con detalles de productos
const getOrdersReport = async (req, res) => {
    try {
        const { fechaInicio, fechaFin } = req.query;

        let query = `
            SELECT 
                p.id as pedido_id,
                p.total as pedido_total,
                p.estado as pedido_estado,
                p.fecha_creacion as pedido_fecha,
                u.nombre as usuario_nombre,
                u.email as usuario_email,
                COUNT(pp.id) as total_productos,
                SUM(pp.cantidad) as total_items,
                GROUP_CONCAT(
                    CONCAT(pr.nombre, ' (', pp.cantidad, 'x$', pp.precio_unitario, ')')
                    SEPARATOR ', '
                ) as productos_detalle
            FROM pedidos p
            JOIN usuarios u ON p.usuario_id = u.id
            LEFT JOIN pedido_productos pp ON p.id = pp.pedido_id
            LEFT JOIN productos pr ON pp.producto_id = pr.id
        `;

        let params = [];

        if (fechaInicio && fechaFin) {
            query += ' WHERE p.fecha_creacion BETWEEN ? AND ?';
            params.push(fechaInicio, fechaFin);
        }

        query += `
            GROUP BY p.id, u.nombre, u.email
            ORDER BY p.fecha_creacion DESC
        `;

        const reporte = await executeQuery(query, params);

        res.json({
            success: true,
            message: 'Reporte de pedidos generado exitosamente',
            data: reporte
        });

    } catch (error) {
        console.error('Error al generar reporte de pedidos:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    createOrder,
    getUserOrders,
    getAllOrders,
    getOrderById,
    updateOrderStatus,
    getOrdersReport
};