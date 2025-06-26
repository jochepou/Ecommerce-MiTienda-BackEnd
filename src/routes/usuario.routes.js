import { Router } from 'express';
import { Usuario } from '../models/index.js';

const router = Router();

// --- GET /api/usuarios (Obtener todos los usuarios) ---
router.get('/', async (req, res) => {
  try {
    const usuarios = await Usuario.findAll();
    res.status(200).json(usuarios);
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- GET /api/usuarios/:id (Obtener un usuario por ID) ---
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const usuario = await Usuario.findByPk(id);
    if (usuario) {
      res.status(200).json(usuario);
    } else {
      res.status(404).json({ message: 'usuario no encontrado' });
    }
  } catch (error) {
    console.error("Error al obtener usuario:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- POST /api/usuarios (Crear un nuevo usuario) ---
router.post('/', async (req, res) => {
  try {
    const nuevoUsuario = await Usuario.create(req.body);
    res.status(201).json(nuevoUsuario);
  } catch (error) {
    console.error("Error al crear usuario:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- PUT /api/usuarios/:id (Actualizar un usuario existente) ---
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const usuario = await Usuario.findByPk(id);
    if (usuario) {
      const actualizado = await usuario.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'usuario no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar usuario:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

// --- DELETE /api/usuarios/:id (Eliminar un usuario) ---
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Usuario.destroy({ where: { id: id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'usuario eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'usuario no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
});

export default router;