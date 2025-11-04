// src/routes/admin.routes.js
import { Router } from "express";
import {
  obtenerAdmins,
  obtenerAdminPorId,
  crearAdmin,
  actualizarAdmin,
  eliminarAdmin,
} from "../controllers/admin.controller.js";
import { requireAdminBasicAuth } from "../middleware/basicAuthAdmin.js";

const router = Router();

/**
 * 📌 Todas las rutas de este archivo requieren que el admin esté autenticado
 * mediante Basic Auth (usuario/contraseña plano).
 */
router.use(requireAdminBasicAuth);

/* ==================== DASHBOARD (VALIDACIÓN + DATA) ==================== */
/**
 * GET /api/admin/dashboard-data
 * - Protegido con Basic.
 * - Sirve para validar credenciales (login) y cargar datos iniciales del dashboard.
 */
router.get("/dashboard-data", (req, res) => {
  const admin = req.admin || {};
  return res.json({
    ok: true,
    admin: {
      id: admin.id ?? admin.idAdmin,
      email: admin.email,
      nombre: admin.nombre,
      puesto: admin.puesto,
      fechaInicio: admin.fechaInicio,
    },
    // Podés agregar métricas/resúmenes reales del dashboard acá:
    widgets: [],
    charts: [],
  });
});

/* ==================== CRUD DE ADMINS (PROTEGIDO) ==================== */

// ✅ Obtener todos los admins
router.get("/", obtenerAdmins);

// ✅ Obtener un admin específico por ID
router.get("/:id", obtenerAdminPorId);

// ✅ Crear un nuevo admin
router.post("/", crearAdmin);

// ✅ Actualizar un admin existente
router.put("/:id", actualizarAdmin);

// ✅ Eliminar un admin
router.delete("/:id", eliminarAdmin);

export default router;
