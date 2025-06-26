import { Router } from 'express';
import { Carrito } from '../models/index.js';

const router = Router();

// --- GET /api/carritos (Obtener todos los carritos) ---
router.get('/', async (req, res) => {
  try {
    const carritos = await Carrito.findAll();
    res.status(200).json(carritos);
  } catch (error) {
    console.error("Error al obtener carritos:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/carritos/:id (Obtener un carrito por ID) ---
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const carrito = await Carrito.findByPk(id);
    if (carrito) {
      res.status(200).json(carrito);
    } else {
      res.status(404).json({ message: 'Carrito no encontrado' });
    }
  } catch (error) {
    console.error("Error al obtener Carrito:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- POST /api/carritos (Crear un nuevo carrito) ---
router.post('/', async (req, res) => {
  try {
    const nuevoCarrito = await Carrito.create(req.body);
    res.status(201).json(nuevoCarrito);
  } catch (error) {
    console.error("Error al crear carrito:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- PUT /api/carritos/:id (Actualizar un carrito existente) ---
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const carrito = await Carrito.findByPk(id);
    if (carrito) {
      const actualizado = await carrito.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'Carrito no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar carrito:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- DELETE /api/carritos/:id (Eliminar un carrito) ---
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Carrito.destroy({ where: { id: id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'Carrito eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'Carrito no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar carrito:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

export default router;