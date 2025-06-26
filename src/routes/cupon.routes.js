import express from 'express';
import Cupon from '../models/Cupon.js'; // Importamos el modelo 
import { Router } from 'express';


const router = express.Router();

// Obtener todos los cupones
router.get('/', async (req, res) => {
  try {
    const cupones = await Cupon.findAll();
    res.json(cupones);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener cupones' });
  }
});

// Obtener un cupón por ID
router.get('/:id', async (req, res) => {
  try {
    const cupon = await Cupon.findByPk(req.params.id);
    if (!cupon) return res.status(404).json({ error: 'Cupón no encontrado' });
    res.json(cupon);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener el cupón' });
  }
});

// Crear un nuevo cupón
router.post('/', async (req, res) => {
  try {
    const nuevoCupon = await Cupon.create(req.body);
    res.status(201).json(nuevoCupon);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear el cupón', detalles: error });
  }
});

// Actualizar un cupón
router.put('/:id', async (req, res) => {
  try {
    const cupon = await Cupon.findByPk(req.params.id);
    if (!cupon) return res.status(404).json({ error: 'Cupón no encontrado' });

    await cupon.update(req.body);
    res.json(cupon);
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar el cupón', detalles: error });
  }
});

// Eliminar un cupón
router.delete('/:id', async (req, res) => {
  try {
    const cupon = await Cupon.findByPk(req.params.id);
    if (!cupon) return res.status(404).json({ error: 'Cupón no encontrado' });

    await cupon.destroy();
    res.json({ mensaje: 'Cupón eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar el cupón' });
  }
});

router.get('/validar/:codigo', async (req, res) => {
  const { codigo } = req.params;

  try {
    const cupon = await Cupon.findOne({
      where: {codigo, activo: true}
    });

    if (!cupon) {
      return res.status(404).json({ valido: false, mensaje: 'Cupón no válido o inactivo.' });
    }

    return res.json({valido: true, descuento: cupon.descuento, nombre: cupon.nombre, id: cupon.id});

  } catch (error) {
    console.error('Error al validar cupón:', error);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

export default router;
