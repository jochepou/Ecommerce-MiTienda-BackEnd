import { Router } from 'express';
import { Producto } from '../models/index.js';

const router = Router();

// --- GET /api/productos (Obtener todos los productos) ---
router.get('/', async (req, res) => {
  try {
    const productos = await Producto.findAll();
    res.status(200).json(productos);
  } catch (error) {
    console.error("Error al obtener productos:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/productos/:id (Obtener un producto por ID) ---
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.findByPk(id);
    if (producto) {
      res.status(200).json(producto);
    } else {
      res.status(404).json({ message: 'Producto no encontrado' });
    }
  } catch (error) {
    console.error("Error al obtener el producto:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/productos/ofertas (Obtener productos en oferta) ---      // NUEVOS CAMPOS AGREGADOS (Simulacro 2)
router.get('/ofertas', async (req, res) => {
  try {
    const productosEnOferta = await Producto.findAll({
      where: { oferta: true }
    });
    res.status(200).json(productosEnOferta);
  } catch (error) {
    console.error("Error al obtener productos en oferta:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/productos/descuento (Descuentos mayores al 50%) ---   // NUEVOS CAMPOS AGREGADOS (Simulacro 2)
router.get('/descuento', async (req, res) => {
  try {
    const productosConDescuento = await Producto.findAll({
      where: {
        descuento: {
          [Op.gt]: 50 // Sequelize operator: mayor que 50
        }
      }
    });
    res.status(200).json(productosConDescuento);
  } catch (error) {
    console.error("Error al obtener productos con alto descuento:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- POST /api/productos (Crear un nuevo producto) ---
router.post('/', async (req, res) => {
  try {
    const nuevoProducto = await Producto.create(req.body);
    res.status(201).json(nuevoProducto);
  } catch (error) {
    console.error("Error al crear producto:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- PUT /api/productos/:id (Actualizar un producto existente) ---
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.findByPk(id);
    if (producto) {
      const actualizado = await producto.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'Producto no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar producto:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- DELETE /api/productos/:id (Eliminar un producto) ---
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Producto.destroy({ where: { id: id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'Producto eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'Producto no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar producto:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

export default router;