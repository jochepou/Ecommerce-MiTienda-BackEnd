import { Router } from 'express';
import {
  obtenerTelefonos,
  obtenerTelefonoPorId,
  crearTelefono,
  actualizarTelefono,
  eliminarTelefono
} from '../controllers/telefono.controller.js';

const router = Router();

router.get('/', obtenerTelefonos);
router.get('/:id', obtenerTelefonoPorId);
router.post('/', crearTelefono);
router.put('/:id', actualizarTelefono);
router.delete('/:id', eliminarTelefono);

export default router;
