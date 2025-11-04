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

// Routers
import apiRouter from "./src/routes/index.routes.js";      // contiene chat + system + resto
import adminRouter from "./src/routes/admin.routes.js";
import multerRouter from "./src/routes/multer.routes.js";

// Notificaciones
import notifications from "./src/controllers/notifications.controller.js";

// Middlewares propios
import { validateChatRequest } from "./src/middleware/validation.js";
import { errorHandler } from "./src/middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
const USE_SOCKETS = process.env.USE_SOCKETS === "1";

// __dirname ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* Seguridad & utilidades */
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false, // importante para assets cross-origin
  })
);
app.use(compression());
app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));

/* CORS base */
const FRONTEND_URLS =
  NODE_ENV === "production"
    ? ["https://joche.com"]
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

/* Cookies / Passport */
app.use(cookieParser(process.env.COOKIE_SECRET || "dev-secret"));
app.use(passport.initialize());

/* Rate limit para /api */
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "300000", 10),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Demasiadas peticiones desde esta IP, intenta de nuevo más tarde.",
    code: "RATE_LIMIT_EXCEEDED",
  },
});
app.use("/api", limiter);

/* Health */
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

/* Estáticos con headers CORP/CORS para evitar NotSameOrigin */
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    setHeaders(res) {
      // permitir que cualquier front (5173/5174) consuma imágenes
      res.setHeader("Access-Control-Allow-Origin", "*");
      // evita el bloqueo por Cross-Origin-Resource-Policy
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      // cache simple
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
    },
  })
);

/* Routers bajo /api */
app.use("/api", apiRouter);          // ya incluye /chat y /system dentro
app.use("/api/admin", adminRouter);
app.use("/api", multerRouter);

/* 404 */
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

/* Errores */
app.use(errorHandler);

/* HTTP + sockets */
const server = http.createServer(app);

/* Notificaciones */
notifications.initDb(path.join(__dirname, "db", "notifications.sqlite"));
console.log("✅ Base de datos de notificaciones lista");

/* Socket.IO (opcional) */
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

/* Arranque */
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
      console.log(USE_SOCKETS ? "📡 Socket.IO habilitado" : "📧 WebSocket deshabilitado (solo API)");
    });
  } catch (error) {
    console.error("❌ Error al inicializar el servidor:", error);
    process.exit(1);
  }
};
startServer();

/* Señales */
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
