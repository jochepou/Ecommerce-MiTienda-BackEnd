// src/routes/index.routes.js
import { Router } from "express";

import adminRoutes from "./admin.routes.js";
import categoriaRoutes from "./categoria.routes.js";
import etiquetaRoutes from "./etiqueta.routes.js";
import usuarioRoutes from "./usuario.routes.js";   // CRUD + /perfil
import carritoRoutes from "./carrito.routes.js";
import carritoxproductoRoutes from "./carritoxproducto.routes.js";
import pedidoxproductoRoutes from "./pedidoxproducto.routes.js";
import productoRoutes from "./producto.routes.js";
import proveedorRoutes from "./proveedor.routes.js";
import telefonoRoutes from "./telefono.routes.js";
import authRoutes from "./auth.routes.js";         // register/login/refresh (JWT)
import notificationsRoutes from "./notifications.routes.js";

// 👉 nuevos routers
import chatRoutes from "./chat.js";                // /api/chat (POST, GET /categories, /examples, etc.)
import systemRoutes from "./system.routes.js";     // /api (status, config, stats, ping, info)

const router = Router();

/* ==========================================================
 * 🧭 RUTAS PÚBLICAS Y DE USUARIO (JWT)
 * ========================================================== */
router.use("/auth", authRoutes);
router.use("/usuarios", usuarioRoutes);
router.use("/categorias", categoriaRoutes);
router.use("/etiquetas", etiquetaRoutes);
router.use("/carritoxproductos", carritoxproductoRoutes);
router.use("/pedidoxproductos", pedidoxproductoRoutes);
router.use("/productos", productoRoutes);
router.use("/proveedores", proveedorRoutes);
router.use("/telefonos", telefonoRoutes);
router.use("/carritos", carritoRoutes);
router.use("/", notificationsRoutes);

/* ==========================================================
 * 💬 CHATBOT
 * ========================================================== */
// Quedará montado como /api/chat/... si en app.js haces app.use("/api", indexRouter)
router.use("/chat", chatRoutes);

/* ==========================================================
 * 🩺 SISTEMA / ESTADO / INFO
 * ========================================================== */
// Endpoints: GET /api, /api/status, /api/config, /api/stats, /api/ping
router.use("/", systemRoutes);

/* ==========================================================
 * 🔐 RUTAS ADMIN (Basic Auth)
 * ==========================================================
 * Este router contiene:
 *  - /api/admin/dashboard-data  ✅ (para login y validación)
 *  - /api/admin/...             ✅ (CRUD admin protegido)
 */
router.use("/admin", adminRoutes);

export default router;
