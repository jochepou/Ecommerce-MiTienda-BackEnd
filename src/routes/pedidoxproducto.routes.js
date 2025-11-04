import { Router } from 'express';
import {
  obtenerPedidoxProductos,
  obtenerPedidoxProductoPorId,
  crearPedidoxProducto,
  actualizarPedidoxProducto,
  eliminarPedidoxProducto
} from '../controllers/pedidoxproducto.controller.js';

const router = Router();

router.get('/', obtenerPedidoxProductos);
router.get('/:id', obtenerPedidoxProductoPorId);
router.post('/', crearPedidoxProducto);
router.put('/:id', actualizarPedidoxProducto);
router.delete('/:id', eliminarPedidoxProducto);

export default router;
