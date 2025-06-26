import { Router } from 'express';
import { Pedido } from '../models/index.js';

const router = Router();

// --- GET /api/pedidos (Obtener todos los pedidos) ---
router.get('/', async (req, res) => {
  try {
    const pedidos = await Pedido.findAll();
    res.status(200).json(pedidos);
  } catch (error) {
    console.error(`Error al obtener Pedido con id ${id}:`, error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/pedidos/:id (Obtener un pedido por ID) ---
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pedido = await Pedido.findByPk(id);
    if (pedido) {
      res.status(200).json(pedido);
    } else {
      res.status(404).json({ message: 'Pedido no encontrado' });
    }
  } catch (error) {
    console.error(`Error al obtener Pedido con id ${id}:`, error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- POST /api/pedidos (Crear un nuevo pedido) ---
router.post('/', async (req, res) => {
  try {
    const nuevoPedido = await Pedido.create(req.body);
    res.status(201).json(nuevoPedido);
  } catch (error) {
    console.error("Error al crear pedido:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- PUT /api/pedidos/:id (Actualizar un pedido existente) ---
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pedido = await Pedido.findByPk(id);
    if (pedido) {
      const actualizado = await pedido.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'Pedido no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar pedido:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- DELETE /api/pedidos/:id (Eliminar un pedido) ---
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Pedido.destroy({ where: { id: id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'Pedido eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'Pedido no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar pedido:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

export default router;