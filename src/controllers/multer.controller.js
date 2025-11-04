// src/controllers/multer.controller.js

import path from 'path';
import fs from 'fs';
import { uploadsDir, sanitizeFolderName } from '../middleware/multerConfig.js';

// fs.promises: proporciona métodos para operaciones de archivos con promesas (procesamiento asincrono)
const fsPromises = fs.promises;
// crea un Set: colección de valores únicos
// diferencia entre Set y un Array: Set no permite valores duplicados y es más eficiente para operaciones de pertenencia
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.avif']);

// reemplaza todos los caracteres \ por /
const toPosixPath = (value = '') => value.replace(/\\/g, '/');

// evalúa si el archivo es una imagen
// el metodo has: retorna true si el valor está en el Set
const isImageFile = (fileName) => IMAGE_EXTENSIONS.has(path.extname(fileName).toLowerCase());

// construye la URL de la imagen
// get('host'): retorna el nombre del host, por ejemplo: localhost:4000
const buildFileUrl = (req, relativePath) =>
  `${req.protocol}://${req.get('host')}/ver/${toPosixPath(relativePath)}`;

const sanitizeFileName = (name = '') => {
  if (!name) return '';

  // path.basename: retorna el nombre base del archivo, por ejemplo: archivo.jpg
  if (name !== path.basename(name)) return '';

  // reemplaza todos los caracteres que no sean letras, números, guiones o guiones bajos por una cadena vacía
  const sanitized = name.replace(/[^a-zA-Z0-9-_.]/g, '');
  if (sanitized !== name) return '';

  return sanitized;
};

export const responderEstado = (_req, res) => {
  res.json({ message: 'API de subida de archivos con Multer operativa.' });
};

export const listarImagenes = async (req, res, next) => {
  try {
    const rawFolder = req.query.folder || '';
    const sanitizedFolder = sanitizeFolderName(rawFolder);
    const targetDir = sanitizedFolder ? path.join(uploadsDir, sanitizedFolder) : uploadsDir;

    let dirExists = true;

    try {
      const stats = await fsPromises.stat(targetDir);
      dirExists = stats.isDirectory();
    } catch (error) {
      if (error.code === 'ENOENT') {
        dirExists = false;
      } else {
        throw error;
      }
    }

    if (!dirExists) {
      return res.json({
        folder: sanitizedFolder ? toPosixPath(sanitizedFolder) : null,
        count: 0,
        files: [],
      });
    }

    const entries = await fsPromises.readdir(targetDir, { withFileTypes: true });
    const relativeFolder = sanitizedFolder ? toPosixPath(sanitizedFolder) : '';

    // Se listan solo archivos de imagen
    const files = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && isImageFile(entry.name))
        .map(async (entry) => {
          const filePath = path.join(targetDir, entry.name);
          const stats = await fsPromises.stat(filePath);
          const relativePath = relativeFolder ? `${relativeFolder}/${entry.name}` : entry.name;

          return {
            storedAs: entry.name,
            name: entry.name,
            size: stats.size,
            url: buildFileUrl(req, relativePath),
            folder: relativeFolder || null,
            relativePath,
          };
        })
    );

    res.json({
      folder: relativeFolder || null,
      count: files.length,
      files,
    });
  } catch (error) {
    next(error);
  }
};

export const subirImagenSimple = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo.' });
  }

  // IMPORTANTE: la grabación del archivo en disco se realiza en el middleware multer que se ejecuta antes.

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const folder = req.uploadSubfolder ? toPosixPath(req.uploadSubfolder) : '';
  const pathSegments = [folder, req.file.filename].filter(Boolean);
  const fileUrl = `${baseUrl}/ver/${pathSegments.join('/')}`;

  res.status(201).json({
    message: 'Archivo subido correctamente.',
    file: {
      name: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: fileUrl,
    },
  });
};

export const subirImagenMultiple = (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No se recibieron archivos.' });
  }

  const host = `${req.protocol}://${req.get('host')}`;
  const relativeFolder = req.uploadSubfolder ? toPosixPath(req.uploadSubfolder) : '';

  const files = req.files.map((file) => {
    const relativePath = relativeFolder ? `${relativeFolder}/${file.filename}` : file.filename;
    return {
      name: file.originalname,
      storedAs: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      url: `${host}/ver/${toPosixPath(relativePath)}`,
      folder: relativeFolder || null,
    };
  });

  res.status(201).json({
    message: `Se subieron ${files.length} archivo(s) correctamente.`,
    folder: relativeFolder || null,
    files,
  });
};

export const eliminarImagen = async (req, res, next) => {
  try {
    const rawFolder = req.body?.folder ?? req.query?.folder ?? '';
    const rawFilename = req.body?.filename ?? req.query?.filename;

    if (!rawFilename) {
      return res.status(400).json({ error: 'Nombre de archivo requerido.' });
    }

    const sanitizedFilename = sanitizeFileName(rawFilename);
    if (!sanitizedFilename) {
      return res.status(400).json({ error: 'Nombre de archivo inválido.' });
    }

    const sanitizedFolder = sanitizeFolderName(rawFolder);
    const targetDir = sanitizedFolder ? path.join(uploadsDir, sanitizedFolder) : uploadsDir;
    const filePath = path.join(targetDir, sanitizedFilename);

    await fsPromises.unlink(filePath);

    res.json({
      message: 'Archivo eliminado correctamente.',
      filename: sanitizedFilename,
      folder: sanitizedFolder ? toPosixPath(sanitizedFolder) : null,
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({ error: 'Archivo no encontrado.' });
    }
    next(error);
  }
};

export const rutaNoEncontrada = (_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
};
