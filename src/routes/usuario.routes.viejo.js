// src/routes/usuario.routes.js
import { Router } from "express";
import {
  perfilController,
  getUsuarios,
  getUsuario,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario,
} from "../controllers/usuario.controller.js";

import { protect, requireAdminAuth } from "../middleware/auth.middleware.js";
import { validateUsuarioCreate, validatePagination } from "../middleware/validation.js";

const router = Router();

/**
 * PERFIL - sólo para usuarios logueados (token de usuario)
 */
router.get("/perfil", protect, perfilController);

/**
 * CRUD de usuarios - sólo para ADMIN (token de admin)
 */
router.get("/", requireAdminAuth, validatePagination, getUsuarios);
router.get("/:id", requireAdminAuth, getUsuario);
router.post("/", requireAdminAuth, validateUsuarioCreate, crearUsuario);
router.put("/:id", requireAdminAuth, actualizarUsuario);
router.delete("/:id", requireAdminAuth, eliminarUsuario);

export default router;
