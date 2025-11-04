// src/routes/producto.routes.js
import { Router } from 'express';
import {
  obtenerProductos,
  obtenerProductoPorId,
  obtenerProductosEnOferta,
  obtenerProductosConDescuento,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} from '../controllers/producto.controller.js';

const router = Router();

// 👇 primero las rutas específicas
router.get('/ofertas', obtenerProductosEnOferta);
router.get('/descuento', obtenerProductosConDescuento);

// 👇 luego las generales
router.get('/', obtenerProductos);
router.get('/:id', obtenerProductoPorId);

router.post('/', crearProducto);
router.put('/:id', actualizarProducto);
router.delete('/:id', eliminarProducto);

export default router;
