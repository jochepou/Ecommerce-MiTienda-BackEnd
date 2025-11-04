// src/routes/multer.routes.js
/*
  Rutas del API para manejo de imágenes con Multer.
  Montar bajo /api (index.js → app.use('/api', multerRouter))
*/

import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { getUpload, uploadsDir } from '../middleware/multerConfig.js';
import {
  responderEstado,
  listarImagenes,
  subirImagenSimple,
  subirImagenMultiple,
  eliminarImagen,
  rutaNoEncontrada,
} from '../controllers/multer.controller.js';

const router = express.Router();

// Middlewares Multer
const singleUpload = getUpload('image');         // 1 archivo -> campo "image"
const multipleUpload = getUpload('images', 12);  // hasta 12 archivos -> campo "images"

/* Servir archivos estáticos desde /ver (p.ej. /api/ver/mi-carpeta/foto.jpg) */
router.use('/ver', express.static(uploadsDir));

/* Health específico de este módulo */
router.get('/upload/health', responderEstado);

/* Listar imágenes de una carpeta (query: ?folder=subcarpeta/opcional) */
router.get('/upload/list', listarImagenes);

/* Subida simple */
router.post('/upload', singleUpload, subirImagenSimple);

/* Subida múltiple (body: folder opcional + campo "images") */
router.post('/upload/multiple', multipleUpload, subirImagenMultiple);

/* Eliminar imagen (body/query: filename y folder opcional) */
router.delete('/upload', eliminarImagen);

/* =========================
   NUEVO: GET /api/imagenes
   =========================
   Devuelve la lista de archivos de /uploads (raíz), pensando
   en el selector del front. Si querés incluir subcarpetas, avisame
   y lo hacemos recursivo.
*/
router.get('/imagenes', async (req, res) => {
  try {
    const files = await fs.readdir(uploadsDir); // raíz de /uploads
    const images = files
      .filter((f) => /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f))
      .map((filename) => ({
        id: filename,
        filename,
        originalname: filename,
        // Importante: URL pública sirviéndose desde index.js → app.use('/uploads', ...)
        url: `/uploads/${filename}`,
      }));
    res.json(images);
  } catch (err) {
    console.error('Listar /api/imagenes:', err);
    res.status(500).json({ message: 'No se pudo listar imágenes' });
  }
});

/* ---- Opción A: sin catch-all aquí (recomendado) ---- */
// Deja que el 404 global del server maneje rutas inexistentes de /api.

/* ---- Opción B: catch-all SOLO para prefijos de este módulo ---- */
// router.use(['/upload', '/upload/*', '/ver', '/ver/*'], rutaNoEncontrada);

export default router;
