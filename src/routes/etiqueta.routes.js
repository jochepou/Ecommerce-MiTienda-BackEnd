import { Router } from 'express';
import {
    obtenerEtiquetas,
    obtenerEtiquetaPorId,
    crearEtiqueta,
    actualizarEtiqueta,
    eliminarEtiqueta
} from '../controllers/etiqueta.controller.js';

const router = Router();

router.get('/', obtenerEtiquetas);
router.get('/:id', obtenerEtiquetaPorId);
router.post('/', crearEtiqueta);
router.put('/:id', actualizarEtiqueta);
router.delete('/:id', eliminarEtiqueta);

export default router;
