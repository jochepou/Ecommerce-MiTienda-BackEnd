// src/routes/system.routes.js
import { Router } from "express";
import { testConnection as testDbConnection } from "../config/database.js";
import { generateText } from "../config/gemini.js";

const router = Router();

/** Helper: uptime legible */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  let result = "";
  if (days > 0) result += `${days}d `;
  if (hours > 0) result += `${hours}h `;
  if (minutes > 0) result += `${minutes}m `;
  result += `${secs}s`;

  return result.trim();
}

/** Helper: orígenes permitidos (sin depender de middleware externo) */
function getAllowedOrigins() {
  const fromEnv = process.env.CORS_ORIGINS || "";
  return fromEnv
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

/** Health check rápido para Gemini (no necesitamos tocar gemini.js) */
async function testGeminiConnection() {
  try {
    const res = await generateText([
      { role: "system", content: "You are a ping responder." },
      { role: "user", content: "ping" },
    ]);
    return !!(res && res.success && typeof res.text === "string");
  } catch {
    return false;
  }
}

/* ============================
   GET /api (info general)
============================ */
router.get("/", (req, res) => {
  res.json({
    name: "Chatbot API - Tienda de Tortas",
    version: "1.0.0",
    description: "API para chatbot especializado en tienda de tortas y repostería",
    status: "active",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    endpoints: {
      chat: "POST /api/chat - Enviar mensaje al chatbot",
      health: "GET /api/health - Estado simple",
      info: "GET /api - Información de la API",
      status: "GET /api/status - Estado detallado de servicios",
      config: "GET /api/config - Config no sensible",
      stats: "GET /api/stats - Estadísticas básicas",
      ping: "GET /api/ping - Latencia",
    },
    features: [
      "Consultas sobre productos",
      "Información de envíos",
      "Medios de pago",
      "Creación de tortas personalizadas (solo texto)",
      "Clasificación automática de preguntas",
    ],
    supportedCategories: ["productos", "envios", "medios_pagos", "creacion_torta", "general"],
  });
});

/* ============================
   GET /api/status (detalle)
============================ */
router.get("/status", async (req, res) => {
  const status = {
    api: {
      status: "online",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version,
    },
    database: {
      status: "checking...",
      connected: false,
      lastCheck: null,
    },
    gemini: {
      status: "checking...",
      connected: false,
      lastCheck: null,
    },
    cors: {
      allowedOrigins: getAllowedOrigins(),
      status: "configured",
    },
  };

  try {
    const dbOk = await testDbConnection();
    status.database = {
      status: dbOk ? "connected" : "disconnected",
      connected: dbOk,
      lastCheck: new Date().toISOString(),
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
    };
  } catch (error) {
    status.database = {
      status: "error",
      connected: false,
      lastCheck: new Date().toISOString(),
      error: error.message,
    };
  }

  try {
    const gemOk = await testGeminiConnection();
    status.gemini = {
      status: gemOk ? "connected" : "disconnected",
      connected: gemOk,
      lastCheck: new Date().toISOString(),
      model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
    };
  } catch (error) {
    status.gemini = {
      status: "error",
      connected: false,
      lastCheck: new Date().toISOString(),
      error: error.message,
    };
  }

  const overallStatus = status.database.connected && status.gemini.connected ? "healthy" : "degraded";

  res.status(overallStatus === "healthy" ? 200 : 503).json({
    overall: overallStatus,
    services: status,
    checks: {
      database: status.database.connected,
      gemini: status.gemini.connected,
      api: true,
    },
  });
});

/* =================================
   GET /api/config (no sensible)
================================= */
router.get("/config", (req, res) => {
  res.json({
    environment: process.env.NODE_ENV || "development",
    rateLimiting: {
      windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 900000),
      maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 100),
    },
    chatbot: {
      maxResponseLength: Number(process.env.CHATBOT_MAX_RESPONSE_LENGTH || 500),
      timeout: Number(process.env.CHATBOT_TIMEOUT || 10000),
    },
    features: {
      imageGeneration: false,
      conversationMemory: false,
      multiLanguage: false,
    },
    version: "1.0.0",
    lastUpdated: "2025-01-01",
  });
});

/* =================================
   GET /api/stats (básicas)
================================= */
router.get("/stats", (req, res) => {
  res.json({
    uptime: {
      seconds: Math.floor(process.uptime()),
      formatted: formatUptime(process.uptime()),
    },
    memory: {
      usedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      totalMB: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    },
    system: {
      platform: process.platform,
      nodeVersion: process.version,
      arch: process.arch,
    },
    timestamp: new Date().toISOString(),
  });
});

/* =================================
   /api/ping (latencia)
================================= */
// middleware primero (para medir latencia correctamente)
router.use("/ping", (req, _res, next) => {
  req.startTime = Date.now();
  next();
});

router.get("/ping", (req, res) => {
  res.json({
    message: "pong",
    timestamp: new Date().toISOString(),
    latencyMs: Date.now() - (req.startTime || Date.now()),
  });
});

export default router;
