// index.js
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import passport from "passport";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import http from "http";
import { Server as SocketIOServer } from "socket.io";

// DB (Sequelize)
import sequelize from "./src/config/database.js";
import "./src/config/passport.js";
import "./src/models/index.js";

// Routers existentes
import apiRouter from "./src/routes/index.routes.js";      // /api/*
import adminRouter from "./src/routes/admin.routes.js";    // /api/admin/*
import multerRouter from "./src/routes/multer.routes.js";  // /api/upload*, /api/ver/* y /api/imagenes

// 🔔 Notificaciones (SQLite)
import notifications from "./src/controllers/notifications.controller.js";

// Chatbot: rutas y validación
import indexApiRoutes from "./src/routes/system.routes.js";    // GET /api, /api/status, /api/config, etc.
import chatRoutes from "./src/routes/chat.js";             // POST /api/chat, GET /api/chat/*
import { validateChatRequest } from "./src/middleware/validation.js";
import { errorHandler } from "./src/middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
const USE_SOCKETS = process.env.USE_SOCKETS === "1";

// __dirname en ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* =============== Seguridad & utilidades =============== */
app.use(
  helmet({
    contentSecurityPolicy: false, // desactiva CSP en dev; activalo en prod si corresponde
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());
app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));

/* =============== CORS =============== */
const FRONTEND_URLS =
  NODE_ENV === "production"
    ? ["https://joche.com"] // ajustá tu dominio real de prod
    : ["http://localhost:5173", "http://localhost:5174"];

const corsOptions = {
  origin: (origin, cb) => {
    if (!origin || FRONTEND_URLS.includes(origin)) return cb(null, true);
    return cb(new Error(`Origen no permitido por CORS: ${origin}`));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "authorization", "x-admin-token"],
  credentials: false,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

/* Proxy */
app.set("trust proxy", 1);

/* Parsers */
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

/* Cookies (si las usás en otros flujos) */
app.use(cookieParser(process.env.COOKIE_SECRET || "dev-secret"));

/* Passport (usuarios JWT/OAuth) */
app.use(passport.initialize());

/* =============== Rate limiting (solo /api) =============== */
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "300000", 10), // 5 min default
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Demasiadas peticiones desde esta IP, intenta de nuevo más tarde.",
    code: "RATE_LIMIT_EXCEEDED",
  },
});
app.use("/api", limiter);

/* =============== Health checks básicos =============== */
app.get("/", (_req, res) => res.send("¡Backend funcionando correctamente!"));
app.get("/healthz", (_req, res) => res.json({ ok: true }));
app.get("/readyz", async (_req, res) => {
  try {
    await sequelize.authenticate();
    return res.json({ db: "ok" });
  } catch {
    return res.status(500).json({ db: "down" });
  }
});
app.get("/health", (_req, res) => res.json({ status: "ok", message: "Servidor funcionando" }));

/* Estáticos: /uploads/... (público) */
app.use(
  "/uploads",
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"], // tus frontends
    methods: ["GET", "HEAD"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  }),
  express.static(path.join(__dirname, "uploads"))
);

/* =============== Validación SOLO para POST /api/chat =============== */
app.use("/api/chat", (req, res, next) => {
  if (req.method === "POST") {
    return validateChatRequest(req, res, next);
  }
  next();
});

/* =============== Routers bajo /api =============== */
/* Tu API existente */
app.use("/api", apiRouter);          // públicas (productos, etc.)
app.use("/api/admin", adminRouter);  // admin (Basic) — protegido dentro del router
app.use("/api", multerRouter);       // upload/list, upload, ver, imagenes

/* NUEVO: endpoints informativos de la API del chatbot */
app.use("/api", indexApiRoutes);     // GET /api, /api/status, /api/config, /api/stats, /api/ping

/* NUEVO: chatbot */
app.use("/api/chat", chatRoutes);    // POST /api/chat y auxiliares /categories, /examples, etc.

/* 404 global */
app.use((req, res, next) => {
  if (res.headersSent) return next();
  return res.status(404).json({
    error: "Ruta no encontrada",
    availableEndpoints: [
      "GET /health | /healthz | /readyz",
      "GET /api               - Info API",
      "GET /api/status        - Estado servicios",
      "GET /api/config        - Config pública",
      "GET /api/chat/categories | /api/chat/examples",
      "POST /api/chat         - Enviar mensaje al chatbot",
    ],
  });
});

/* Manejo centralizado de errores (debe ir al final) */
app.use(errorHandler);

/* ====== HTTP server (necesario si vas a usar Socket.IO) ====== */
const server = http.createServer(app);

/* 🔔 Inicialización DB de notificaciones */
notifications.initDb(path.join(__dirname, "db", "notifications.sqlite"));
console.log("✅ Base de datos de notificaciones lista");

/* ====== (Opcional) Socket.IO ====== */
let io = null;
if (USE_SOCKETS) {
  io = new SocketIOServer(server, {
    cors: { origin: FRONTEND_URLS, methods: ["GET", "POST"] },
  });

  io.on("connection", (socket) => {
    console.log("🟢 Socket conectado:", socket.id);

    socket.on("new_message", async (data) => {
      try {
        const saved = notifications.createNotification({
          name: data.nombre,
          email: data.email,
          subject: `Mensaje de ${data.nombre}`,
          body: data.mensaje,
          timestamp: new Date().toISOString(),
          source: "web_form",
        });

        socket.emit("message_confirmation", { success: true, message: "Mensaje recibido" });
        io.emit("admin_notification", {
          id: saved.id,
          title: `Nuevo mensaje de ${saved.name}`,
          body: saved.body,
          email: saved.email,
          createdAt: saved.timestamp,
          read: saved.read,
        });
      } catch (e) {
        console.error("socket new_message error:", e);
        socket.emit("message_confirmation", { success: false, message: "Error al procesar mensaje" });
      }
    });

    socket.on("disconnect", () => console.log("🔴 Socket desconectado:", socket.id));
  });
}

/* ====== Arranque + sync ====== */
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Conexión a la base de datos establecida correctamente.");
    await sequelize.sync({ alter: true });
    console.log("🔄 Modelos sincronizados con la base de datos.");

    server.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
      console.log(`🌍 Environment: ${NODE_ENV}`);
      console.log(`🤖 API del chatbot: http://localhost:${PORT}/api/chat`);
      console.log(`📖 Documentación API: http://localhost:${PORT}/api`);
      if (USE_SOCKETS) console.log("📡 Socket.IO habilitado");
      else console.log("📧 WebSocket deshabilitado (solo API)");
    });
  } catch (error) {
    console.error("❌ Error al inicializar el servidor:", error);
    process.exit(1);
  }
};

startServer();

/* ====== Manejo de señales ====== */
process.on("uncaughtException", (error) => {
  console.error("Error no capturado:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Promesa rechazada no manejada en:", promise, "razón:", reason);
  process.exit(1);
});

process.on("SIGTERM", () => {
  console.log("SIGTERM recibido, cerrando servidor...");
  server.close(() => {
    console.log("Servidor cerrado correctamente");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("SIGINT recibido, cerrando servidor...");
  server.close(() => {
    console.log("Servidor cerrado correctamente");
    process.exit(0);
  });
});
