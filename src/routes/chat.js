// src/routes/chat.js
import express from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { validateContentType, validateChatRequest } from "../middleware/validation.js";
import { processMessage } from "../controllers/chatController.js";
import { classifyMessage } from "../controllers/classifierController.js";
import { param, validationResult } from "express-validator";

const router = express.Router();

/* ===========================
   DEV LOGGING (arriba)
=========================== */
router.use((req, _res, next) => {
  if (process.env.NODE_ENV === "development") {
    console.log(`💬 Chat request: ${req.method} ${req.originalUrl}`);
    if (req.body?.message) {
      const prev = String(req.body.message).slice(0, 100);
      console.log(`📝 Message preview: ${prev}${req.body.message.length > 100 ? "..." : ""}`);
    }
  }
  next();
});

/* ===========================
   POST /api/chat
=========================== */
router.post(
  "/",
  validateContentType(["application/json"]),
  validateChatRequest,
  asyncHandler(processMessage)
);

/* ===========================
   GET /api/chat/categories
=========================== */
router.get("/categories", (_req, res) => {
  res.json({
    categories: [
      {
        id: "productos",
        name: "Productos",
        description:
          "Consultas sobre teclados, smartphones, notebooks y auriculares: características, precio y stock.",
        examples: [
          "¿Tienen el teclado Logitech G915?",
          "¿Cuál es el precio del Samsung Galaxy S21?",
          "¿Hay stock de la Lenovo ThinkPad X1 Carbon?",
          "¿Los Sony WH-1000XM4 tienen cancelación de ruido?",
        ],
      },
      {
        id: "envios",
        name: "Envíos",
        description: "Zonas de cobertura, tiempos, costos y retiro en tienda.",
        examples: [
          "¿Hacen envíos a Rosario? ¿Cuánto tarda?",
          "¿Puedo retirar en el local?",
        ],
      },
      {
        id: "medios_pagos",
        name: "Medios de Pago",
        description: "Tarjetas, cuotas, Mercado Pago, transferencia y factura.",
        examples: [
          "¿Puedo pagar con tarjeta en 6 cuotas?",
          "¿Aceptan Mercado Pago? ¿Emiten factura?",
        ],
      },
    ],
    usage: {
      endpoint: "POST /api/chat",
      format: {
        message: "string (requerido)",
        userId: "string (opcional)",
        sessionId: "uuid (opcional)",
        context: "object (opcional)",
      },
    },
  });
});

/* ===========================
   GET /api/chat/examples
=========================== */
router.get("/examples", (_req, res) => {
  res.json({
    examples: [
      {
        category: "productos",
        conversation: [
          {
            user: "¿Tienen Logitech G915?",
            bot: "Sí, el Logitech G915 está disponible. ¿Buscás versión TKL o full size? Te paso precio y stock.",
          },
        ],
      },
      {
        category: "envios",
        conversation: [
          {
            user: "¿Hacen envíos a Rosario?",
            bot: "Sí, entregamos en 24–48 h dentro de Rosario. El costo depende del barrio; ¿me pasás la zona?",
          },
        ],
      },
      {
        category: "medios_pagos",
        conversation: [
          {
            user: "¿Puedo pagar con Mercado Pago?",
            bot: "Aceptamos Mercado Pago, tarjetas de crédito/débito y transferencia. También emitimos factura.",
          },
        ],
      },
    ],
    tips: [
      "Indicá marca/modelo si lo sabés (ej.: 'Logitech G915').",
      "Podés pedir precio y stock juntos.",
      "Para envíos, decí tu localidad/barrio para estimar costo y tiempo.",
    ],
  });
});

/* ===========================
   POST /api/chat/validate
=========================== */
router.post(
  "/validate",
  validateContentType(["application/json"]),
  validateChatRequest,
  asyncHandler(async (req, res) => {
    const { message, userId, sessionId, context } = req.validatedData;
    const estimatedCategory = await classifyMessage(message, true);
    res.json({
      valid: true,
      message: "Formato de mensaje válido",
      data: {
        messageLength: message.length,
        hasUserId: !!userId,
        hasSessionId: !!sessionId,
        hasContext: !!context,
        estimatedCategory,
      },
    });
  })
);

/* ===========================
   GET /api/chat/history/:sessionId
=========================== */
router.get(
  "/history/:sessionId",
  param("sessionId").isString().isLength({ min: 3, max: 100 }).withMessage("sessionId inválido"),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ error: "VALIDATION_ERROR", details: errors.array() });
    res.json({
      sessionId: req.params.sessionId,
      messages: [],
      note: "Función de historial en desarrollo",
    });
  }
);

/* ===========================
   DELETE /api/chat/session/:sessionId
=========================== */
router.delete(
  "/session/:sessionId",
  param("sessionId").isString().isLength({ min: 3, max: 100 }).withMessage("sessionId inválido"),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ error: "VALIDATION_ERROR", details: errors.array() });
    res.json({
      message: "Sesión eliminada correctamente",
      sessionId: req.params.sessionId,
      note: "Función de sesiones en desarrollo",
    });
  }
);

export default router;
