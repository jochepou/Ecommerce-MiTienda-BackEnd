import { Router } from 'express';
import { CarritoxProducto } from '../models/index.js';

const router = Router();

// --- GET /api/carritoxproductos (Obtener todos los carritoxproductos) ---
router.get('/', async (req, res) => {
  try {
    const carritoxproductos = await CarritoxProducto.findAll();
    res.status(200).json(carritoxproductos);
  } catch (error) {
    console.error("Error al obtener carritoxproductos:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/carritoxproductos/:id (Obtener un carritoxproducto por ID) ---
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const carritoxproducto = await CarritoxProducto.findByPk(id);
    if (carritoxproducto) {
      res.status(200).json(carritoxproducto);
    } else {
      res.status(404).json({ message: 'CarritoxProducto no encontrado' });
    }
  } catch (error) {
    console.error(`Error al obtener CarritoxProducto con id ${id}:`, error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- POST /api/carritoxproductos (Crear un nuevo carritoxproducto) ---
router.post('/', async (req, res) => {
  try {
    const nuevoCarritoxProducto = await CarritoxProducto.create(req.body);
    res.status(201).json(nuevoCarritoxProducto);
  } catch (error) {
    console.error("Error al crear carritoxproducto:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- PUT /api/carritoxproductos/:id (Actualizar un carritoxproducto existente) ---
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const carritoxproducto = await CarritoxProducto.findByPk(id);
    if (carritoxproducto) {
      const actualizado = await carritoxproducto.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'CarritoxProducto no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar carritoxproducto:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- DELETE /api/carritoxproductos/:id (Eliminar un carritoxproducto) ---
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await CarritoxProducto.destroy({ where: { id: id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'CarritoxProducto eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'CarritoxProducto no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar carritoxproducto:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

export default router;