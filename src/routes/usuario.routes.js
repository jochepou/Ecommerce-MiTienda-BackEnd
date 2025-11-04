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

import { protect } from "../middleware/auth.middleware.js";
import { requireAdminBasicAuth } from "../middleware/basicAuthAdmin.js";
import { validateUsuarioCreate, validatePagination } from "../middleware/validation.js";

const router = Router();

// Perfil (JWT de usuario)
router.get("/perfil", protect, perfilController);

// CRUD de usuarios — protegido con ADMIN BASIC
router.get("/", requireAdminBasicAuth, validatePagination, getUsuarios);
router.get("/:id", requireAdminBasicAuth, getUsuario);
router.post("/", requireAdminBasicAuth, validateUsuarioCreate, crearUsuario);
router.put("/:id", requireAdminBasicAuth, actualizarUsuario);
router.delete("/:id", requireAdminBasicAuth, eliminarUsuario);

export default router;
