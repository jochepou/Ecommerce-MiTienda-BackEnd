// src/routes/categoria.routes.js
import { Router } from "express";
import {
  getCategorias,
  getCategoriaById,
  getProductosByCategoria,
  createCategoria,
  updateCategoria,
  deleteCategoria,
} from "../controllers/categoria.controller.js";
import {
  validatePagination,
  validateCategoriaCreate,
  validateCategoriaUpdate,
  validateCategoriaId,
} from "../middleware/validation.js";
import { requireAdminBasicAuth } from "../middleware/basicAuthAdmin.js";

const router = Router();

// Rutas públicas
router.get("/", validatePagination, getCategorias);
router.get("/:id", validateCategoriaId, getCategoriaById);
router.get("/:id/productos", validateCategoriaId, validatePagination, getProductosByCategoria);

// Rutas protegidas (Basic Auth)
router.post("/", requireAdminBasicAuth, validateCategoriaCreate, createCategoria);
router.put("/:id", requireAdminBasicAuth, validateCategoriaId, validateCategoriaUpdate, updateCategoria);
router.delete("/:id", requireAdminBasicAuth, validateCategoriaId, deleteCategoria);

export default router;
