// src/middleware/multerConfig.js

/*
  Configuración de Multer para almacenar imágenes en disco con soporte para
  carpetas dinámicas y sanitización básica. (versión ESM)
*/

import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

/* ======================================================
 * 📁 Configuración de rutas absolutas en ESM
 * ====================================================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* Directorio base donde se almacenan las cargas por defecto */
const uploadsDir = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}


/* ======================================================
 * 🧼 Sanitiza nombres de carpeta
 * ====================================================== */
const sanitizeFolderName = (folderName = '') =>
  folderName
    .toString()
    .trim()
    .replace(/\\/g, '/')
    .split('/')
    .filter(Boolean)
    .map((segment) => segment.replace(/[^a-zA-Z0-9-_]/g, ''))
    .filter(Boolean)
    .join(path.sep);

/* Crea recursivamente la carpeta objetivo si no existe */
const ensureFolderExists = (absolutePath) => {
  if (!fs.existsSync(absolutePath)) {
    fs.mkdirSync(absolutePath, { recursive: true });
  }
};

/* ======================================================
 * 🗂 Estrategia de almacenamiento dinámico
 * ====================================================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const fallbackDir = uploadsDir;
    const rawFolder =
      (req.body && (req.body.folder || req.body.carpeta)) ||
      (req.query && (req.query.folder || req.query.carpeta)) ||
      req.headers['x-upload-folder'];

    if (!rawFolder) {
      req.uploadDestination = fallbackDir;
      req.uploadSubfolder = null;
      return cb(null, fallbackDir);
    }

    const sanitizedFolder = sanitizeFolderName(rawFolder);

    if (!sanitizedFolder) {
      req.uploadDestination = fallbackDir;
      req.uploadSubfolder = null;
      return cb(null, fallbackDir);
    }

    const targetDir = path.join(fallbackDir, sanitizedFolder);
    ensureFolderExists(targetDir);

    req.uploadDestination = targetDir;
    req.uploadSubfolder = sanitizedFolder.replace(/\\/g, '/');
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const extension = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${extension}`);
  },
});

/* ======================================================
 * 🛡 Filtro de archivos — solo imágenes
 * ====================================================== */
const fileFilter = (req, file, cb) => {
  if (/^image\//.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten archivos de imagen.'));
  }
};

/* ======================================================
 * ⏳ Límite de tamaño y exportación de instancia
 * ====================================================== */
const baseLimits = { fileSize: 5 * 1024 * 1024 };
const multerInstance = multer({ storage, fileFilter, limits: baseLimits });

/*
  getUpload: devuelve una función para configurar multer
  para single o array según el uso que requiera.
*/
export const getUpload = (fieldName, maxCount = 1) =>
  maxCount > 1
    ? multerInstance.array(fieldName, maxCount)
    : multerInstance.single(fieldName);

export { uploadsDir, sanitizeFolderName };
