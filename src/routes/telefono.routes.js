import { Router } from 'express';
import { Telefono } from '../models/index.js';

const router = Router();

// --- GET /api/telefonos (Obtener todos los telefonos) ---
router.get('/', async (req, res) => {
  try {
    const telefonos = await Telefono.findAll();
    res.status(200).json(telefonos);
  } catch (error) {
    console.error("Error al obtener telefonos:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/telefonos/:id (Obtener un telefono por ID) ---
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const telefono = await Telefono.findByPk(id);
    if (telefono) {
      res.status(200).json(telefono);
    } else {
      res.status(404).json({ message: 'telefono no encontrado' });
    }
  } catch (error) {
    console.error("Error al obtener telefono:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- POST /api/telefonos (Crear un nuevo telefono) ---
router.post('/', async (req, res) => {
  try {
    const nuevoTelefono = await Telefono.create(req.body);
    res.status(201).json(nuevoTelefono);
  } catch (error) {
    console.error("Error al crear telefono:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- PUT /api/telefonos/:id (Actualizar un telefono existente) ---
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const telefono = await Telefono.findByPk(id);
    if (telefono) {
      const actualizado = await telefono.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'telefono no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar telefono:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- DELETE /api/telefonos/:id (Eliminar un telefono) ---
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Telefono.destroy({ where: { id: id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'telefono eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'telefono no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar telefono:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

export default router;