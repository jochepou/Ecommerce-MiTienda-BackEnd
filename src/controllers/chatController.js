// src/controllers/chatController.js
import { Op } from "sequelize";
import { generateText } from "../config/gemini.js";
import { classifyMessage } from "./classifierController.js";

// ⚠️ Ajusta este import según exportes el modelo:
//  - Si index.js exporta { Producto }:  import { Producto } from "../models/index.js";
//  - Si el modelo es default:           import Producto from "../models/Producto.js";
import { Producto } from "../models/index.js";

/* =================== PROMPTS (ELECTRÓNICA) =================== */
const SYSTEM_PROMPTS = {
  productos: `Sos un asistente de una tienda de electrónica.
Respondé sobre características técnicas, compatibilidad, precio, stock y diferencias entre modelos.
Si falta info, pedila con cortesía (por ejemplo: "¿Buscás teclado con switches lineales o táctiles?"). Sé claro y conciso.`,

  envios: `Sos un asistente de logística de una tienda de electrónica.
Explicá zonas de cobertura, tiempos y costos de envío, retiro en tienda y empaques. Pedí la localidad si falta.`,

  medios_pagos: `Sos un asistente de pagos de una tienda de electrónica.
Detallá: efectivo, tarjetas (crédito/débito), transferencia, billeteras (Mercado Pago), cuotas y factura. Sé preciso.`,

  creacion_torta: `NO USAR en electrónica.`,

  general: `Sos un asistente de una tienda de electrónica. Podés ayudar con productos, envíos y pagos. Sé breve y guiá al usuario si la consulta es ambigua.`,
};

/* ============== UTIL: formateo ARS sin decimales si son .00 ============== */
const toARS = (v) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 2 })
    .format(Number(v ?? 0));

/* =================== CONTROLADOR PRINCIPAL =================== */
export const processMessage = async (req, res) => {
  const startTime = Date.now();
  try {
    const { message, userId, sessionId, context } = req.validatedData || req.body || {};

    const classification = await classifyMessage(String(message || ""), true);

    let response;
    switch (classification.category) {
      case "productos":
        response = await handleProductsQuery(message, context);
        break;
      case "envios":
        response = await handleShippingQuery(message, context);
        break;
      case "medios_pagos":
        response = await handlePaymentQuery(message, context);
        break;
      case "pregunta_no_valida":
        response = await handleInvalidQuery(message, classification);
        break;
      default:
        response = await handleGeneralQuery(message, context);
    }

    const totalTime = Date.now() - startTime;
    return res.json({
      success: true,
      message: response.message,
      category: classification.category,
      confidence: classification.confidence,
      additionalInfo: response.additionalInfo || null,
      metadata: {
        processingTime: totalTime,
        timestamp: new Date().toISOString(),
        userId: userId || null,
        sessionId: sessionId || null,
      },
      ...(process.env.NODE_ENV === "development" && { debug: { classification } }),
    });
  } catch (error) {
    console.error("❌ processMessage:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Error procesando la consulta",
      code: "PROCESSING_ERROR",
    });
  }
};

/* =================== HANDLERS =================== */

// 1) PRODUCTOS → busca primero en DB y si no, LLM
export const handleProductsQuery = async (message, context) => {
  try {
    // Palabras clave para matchear en tu catálogo
    const raw = String(message || "").toLowerCase();
    const terms = [
      // marcas/modelos de tu screenshot
      "logitech", "g915",
      "samsung", "galaxy", "s21",
      "lenovo", "thinkpad", "x1", "carbon",
      "sony", "wh-1000xm4", "wh1000xm4",
      // categorías típicas
      "teclado", "smartphone", "celular", "notebook", "laptop", "auriculares", "headphones",
    ].filter((t) => raw.includes(t));

    let found = [];
    if (terms.length) {
      // construimos un OR dinámico sobre nombre/descripcion
      const ors = terms.map((t) => ({
        [Op.or]: [
          { nombre: { [Op.like]: `%${t}%` } },
          { descripcion: { [Op.like]: `%${t}%` } },
        ],
      }));
      // MySQL es case-insensitive con collation usual; con Postgres usar Op.iLike
      found = await Producto.findAll({
        where: { [Op.and]: ors },
        attributes: ["id", "nombre", "descripcion", "precioUnitario", "stock"],
        limit: 5,
        order: [["id", "ASC"]],
      });
    }

    if (found.length === 0) {
      // fallback a categorías amplias (ej: "tenés teclados?")
      const broad = [];
      if (/teclad/i.test(raw)) broad.push({ nombre: "Teclados" });
      if (/(smartphone|celular|s21|galaxy)/i.test(raw)) broad.push({ nombre: "Smartphones" });
      if (/(notebook|laptop|thinkpad|x1)/i.test(raw)) broad.push({ nombre: "Notebooks" });
      if (/(auricular|headphone|wh-?1000xm4|sony)/i.test(raw)) broad.push({ nombre: "Auriculares" });

      if (broad.length) {
        const msg = `Tenemos opciones en ${broad.map((b) => b.nombre).join(", ")}. ¿Querés que te pase modelos, precio y stock?`;
        return { message: msg, additionalInfo: null, service: "products-db" };
      }
    }

    if (found.length) {
      const lines = found.map(
        (p) =>
          `• ${p.nombre} — ${toARS(p.precioUnitario)} — ${p.stock > 0 ? `Stock: ${p.stock}` : "Sin stock"}`
      );
      const msg = `Esto es lo que encontré:\n${lines.join("\n")}\n\n¿Querés más detalles de alguno?`;
      return { message: msg, additionalInfo: { items: found }, service: "products-db" };
    }

    // Fallback final: LLM
    const msgs = [
      { role: "system", content: SYSTEM_PROMPTS.productos },
      ...(context ? [{ role: "system", content: `Contexto: ${JSON.stringify(context)}` }] : []),
      { role: "user", content: message },
    ];
    const aiResponse = await generateText(msgs);
    return { message: aiResponse.text, additionalInfo: null, service: "products-llm" };
  } catch (error) {
    console.error("Error en consulta de productos:", error);
    return {
      message:
        "Estoy con problemas para consultar el catálogo ahora mismo. ¿Podés intentar de nuevo en un momento?",
      service: "products",
      error: error.message,
    };
  }
};

export const handleShippingQuery = async (message, context) => {
  try {
    const msgs = [
      { role: "system", content: SYSTEM_PROMPTS.envios },
      ...(context ? [{ role: "system", content: `Contexto: ${JSON.stringify(context)}` }] : []),
      { role: "user", content: message },
    ];
    const aiResponse = await generateText(msgs);
    return { message: aiResponse.text, additionalInfo: null, service: "shipping" };
  } catch (error) {
    return {
      message: "No puedo acceder a la info de envíos ahora. ¿Probamos más tarde?",
      service: "shipping",
    };
  }
};

export const handlePaymentQuery = async (message, context) => {
  try {
    const msgs = [
      { role: "system", content: SYSTEM_PROMPTS.medios_pagos },
      ...(context ? [{ role: "system", content: `Contexto: ${JSON.stringify(context)}` }] : []),
      { role: "user", content: message },
    ];
    const aiResponse = await generateText(msgs);
    return { message: aiResponse.text, additionalInfo: null, service: "payments" };
  } catch (error) {
    return { message: "No puedo traer pagos ahora. ¿Intentamos luego?", service: "payments" };
  }
};

export const handleInvalidQuery = async (_message, classification) => {
  const suggestions =
    classification.suggestions || [
      'Productos: "¿Tienen Logitech G915?"',
      'Envíos: "¿Hacen envíos a Rosario y cuánto cuesta?"',
      'Pagos: "¿Puedo pagar en cuotas con tarjeta?"',
    ];
  return {
    message: "No logré entender tu consulta. ¿Podés ser un poco más específico?",
    additionalInfo: { suggestions, categories: ["Productos", "Envíos", "Medios de pago"] },
    service: "invalid_handler",
  };
};

export const handleGeneralQuery = async (message, context) => {
  try {
    const msgs = [
      { role: "system", content: SYSTEM_PROMPTS.general },
      ...(context ? [{ role: "system", content: `Contexto: ${JSON.stringify(context)}` }] : []),
      { role: "user", content: message },
    ];
    const aiResponse = await generateText(msgs);
    return {
      message: aiResponse.text,
      additionalInfo: { canHelp: ["Productos", "Envíos", "Medios de pago"] },
      service: "general",
    };
  } catch {
    return {
      message: "Te puedo ayudar con productos, envíos y formas de pago. ¿Sobre qué tema?",
      service: "general",
    };
  }
};
