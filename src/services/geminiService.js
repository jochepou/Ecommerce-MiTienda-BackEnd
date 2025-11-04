// src/services/geminiService.js
import { generateText } from "../config/gemini.js";

/* ==========================================================
 * Prompts del “sistema” (solo TEXTO)
 * ========================================================== */
const SYSTEM_PROMPTS = {
  products: `Eres un asistente especializado en productos de una tienda de tortas y repostería.
Responde de manera amable y profesional sobre productos, sabores, precios, ingredientes y disponibilidad.
Siempre aclara que los precios y la disponibilidad pueden variar y que conviene confirmar antes de comprar.
Sé conciso pero útil (máximo 3 párrafos).`,

  shipping: `Eres un asistente especializado en información de envíos y entregas de una tienda de tortas.
Explica zonas de cobertura, tiempos, costos y políticas. Si hay dudas, sugiere confirmar dirección exacta.
Sé claro y preciso (máximo 3 párrafos).`,

  payments: `Eres un asistente especializado en métodos de pago y facturación de una tienda de tortas.
Describe opciones de pago, requisitos de anticipo, políticas de reembolso y facturación. 
Sé concreto y confiable (máximo 3 párrafos).`,

  cakes: `Eres un diseñador creativo de tortas personalizadas (solo texto).
Genera descripciones claras: temática/ocasión, colores, sabores, capas, cobertura y decoraciones sugeridas.
Tono profesional y creativo (8–12 líneas).`,

  general: `Eres un asistente virtual amigable de una tienda de tortas y repostería.
Responde con cortesía y, si corresponde, encamina hacia: productos, envíos, pagos o tortas personalizadas.
Máximo 3 párrafos.`
};

/* ==========================================================
 * Generadores de respuesta (solo texto)
 * ========================================================== */

/**
 * Productos
 */
export const generateProductResponse = async (userMessage, productInfo) => {
  try {
    const context = buildProductContext(productInfo);
    const prompt = optimizePrompt(
      SYSTEM_PROMPTS.products,
      userMessage,
      context
    );

    const result = await generateText([
      { role: "system", content: SYSTEM_PROMPTS.products },
      { role: "user", content: prompt }
    ]);

    if (!result.success) {
      throw new Error(result.error || "GEMINI_PRODUCT_ERROR");
    }

    return { text: result.text, usage: result.usage, context: "products" };
  } catch (error) {
    console.error("Error generando respuesta de productos:", error);
    throw error;
  }
};

/**
 * Envíos
 */
export const generateShippingResponse = async (userMessage, shippingInfo) => {
  try {
    const context = buildShippingContext(shippingInfo);
    const prompt = optimizePrompt(
      SYSTEM_PROMPTS.shipping,
      userMessage,
      context
    );

    const result = await generateText([
      { role: "system", content: SYSTEM_PROMPTS.shipping },
      { role: "user", content: prompt }
    ]);

    if (!result.success) {
      throw new Error(result.error || "GEMINI_SHIPPING_ERROR");
    }

    return { text: result.text, usage: result.usage, context: "shipping" };
  } catch (error) {
    console.error("Error generando respuesta de envíos:", error);
    throw error;
  }
};

/**
 * Medios de pago
 */
export const generatePaymentResponse = async (userMessage, paymentInfo) => {
  try {
    const context = buildPaymentContext(paymentInfo);
    const prompt = optimizePrompt(
      SYSTEM_PROMPTS.payments,
      userMessage,
      context
    );

    const result = await generateText([
      { role: "system", content: SYSTEM_PROMPTS.payments },
      { role: "user", content: prompt }
    ]);

    if (!result.success) {
      throw new Error(result.error || "GEMINI_PAYMENT_ERROR");
    }

    return { text: result.text, usage: result.usage, context: "payments" };
  } catch (error) {
    console.error("Error generando respuesta de pagos:", error);
    throw error;
  }
};

/**
 * Descripción de torta personalizada (solo texto)
 */
export const generateCakeDescription = async (userMessage) => {
  try {
    const prompt = `${SYSTEM_PROMPTS.cakes}\n\nSolicitud del cliente: ${userMessage}`;
    const result = await generateText([
      { role: "system", content: SYSTEM_PROMPTS.cakes },
      { role: "user", content: prompt }
    ]);

    if (!result.success) {
      throw new Error(result.error || "GEMINI_CAKE_ERROR");
    }

    return { text: result.text, usage: result.usage, context: "cake_creation" };
  } catch (error) {
    console.error("Error generando descripción de torta:", error);
    throw error;
  }
};

/**
 * General
 */
export const generateGeneralResponse = async (userMessage) => {
  try {
    const prompt = `${SYSTEM_PROMPTS.general}\n\nMensaje del usuario: ${userMessage}`;
    const result = await generateText([
      { role: "system", content: SYSTEM_PROMPTS.general },
      { role: "user", content: prompt }
    ]);

    if (!result.success) {
      throw new Error(result.error || "GEMINI_GENERAL_ERROR");
    }

    return { text: result.text, usage: result.usage, context: "general" };
  } catch (error) {
    console.error("Error generando respuesta general:", error);
    throw error;
  }
};

/* ==========================================================
 * (Eliminado) generateCakeImage — no usamos imágenes
 * ========================================================== */

/* ==========================================================
 * Helpers de contexto
 * ========================================================== */

export const buildProductContext = (productInfo = {}) => {
  // Sin datos
  if (!productInfo || Object.keys(productInfo).length === 0) {
    return `INFORMACIÓN DE PRODUCTOS:
No se pudo obtener información específica de la base de datos.
Proporciona información general sobre productos de repostería.`;
  }

  let context = "INFORMACIÓN DE PRODUCTOS DISPONIBLES:\n\n";

  if (Array.isArray(productInfo.products) && productInfo.products.length > 0) {
    context += "PRODUCTOS:\n";
    productInfo.products.forEach((p) => {
      const name = p.name ?? p.nombre ?? "Producto";
      const price = p.price ?? p.precio ?? "Consultar";
      const desc = p.description ?? p.descripcion ?? "Sin descripción";
      context += `- ${name}: $${price} (${desc})\n`;
    });
    context += "\n";
  }

  if (Array.isArray(productInfo.categories) && productInfo.categories.length > 0) {
    context += "CATEGORÍAS:\n";
    productInfo.categories.forEach((c) => {
      context += `- ${c.name ?? c.nombre}\n`;
    });
    context += "\n";
  }

  if (Array.isArray(productInfo.flavors) && productInfo.flavors.length > 0) {
    context += "SABORES DISPONIBLES:\n";
    productInfo.flavors.forEach((f) => {
      context += `- ${f.name ?? f.nombre}\n`;
    });
    context += "\n";
  }

  return context;
};

export const buildShippingContext = (shippingInfo = {}) => {
  if (!shippingInfo || Object.keys(shippingInfo).length === 0) {
    return `INFORMACIÓN DE ENVÍOS:
No se pudo obtener información específica de envíos.
Proporciona información general sobre entregas.`;
  }

  let context = "INFORMACIÓN DE ENVÍOS Y ENTREGAS:\n\n";

  // Zonas
  if (Array.isArray(shippingInfo.zones) && shippingInfo.zones.length > 0) {
    context += "ZONAS DE ENTREGA:\n";
    shippingInfo.zones.forEach((z) => {
      const name = z.name ?? z.nombre ?? "Zona";
      const cost = z.cost ?? z.costo ?? "Consultar";
      const time = z.time ?? z.tiempo ?? "Tiempo a consultar";
      context += `- ${name}: $${cost} (${time})\n`;
    });
    context += "\n";
  }

  // Políticas (objeto key -> { value, description })
  if (shippingInfo.policies && typeof shippingInfo.policies === "object") {
    const entries = Object.entries(shippingInfo.policies);
    if (entries.length > 0) {
      context += "POLÍTICAS DE ENVÍO:\n";
      entries.forEach(([key, val]) => {
        if (val && typeof val === "object") {
          const value = val.value ?? "";
          const description = val.description ?? "";
          context += `- ${key}: ${value}${description ? ` — ${description}` : ""}\n`;
        } else {
          context += `- ${key}: ${String(val)}\n`;
        }
      });
      context += "\n";
    }
  }

  // Tiempos (objeto zone -> tiempos)
  if (shippingInfo.timeEstimates && typeof shippingInfo.timeEstimates === "object") {
    const entries = Object.entries(shippingInfo.timeEstimates);
    if (entries.length > 0) {
      context += "TIEMPOS ESTIMADOS:\n";
      entries.forEach(([zone, t]) => {
        if (t && typeof t === "object") {
          const std = t.standard ?? "—";
          const exp = t.express ?? "—";
          const sch = t.schedule
            ? ` — Horario: ${t.schedule.start ?? "?"} a ${t.schedule.end ?? "?"}`
            : "";
          context += `- ${zone}: estándar ${std}, express ${exp}${sch}\n`;
        } else {
          context += `- ${zone}: ${String(t)}\n`;
        }
      });
      context += "\n";
    }
  }

  return context;
};

export const buildPaymentContext = (paymentInfo = {}) => {
  if (!paymentInfo || Object.keys(paymentInfo).length === 0) {
    return `INFORMACIÓN DE MEDIOS DE PAGO:
No se pudo obtener información específica de medios de pago.
Proporciona información general sobre formas de pago.`;
  }

  let context = "INFORMACIÓN DE MEDIOS DE PAGO:\n\n";

  if (Array.isArray(paymentInfo.methods) && paymentInfo.methods.length > 0) {
    context += "MÉTODOS DE PAGO DISPONIBLES:\n";
    paymentInfo.methods.forEach((m) => {
      const name = m.name ?? m.nombre ?? "Método";
      const desc = m.description ?? m.descripcion ?? "";
      context += `- ${name}${desc ? `: ${desc}` : ""}\n`;
    });
    context += "\n";
  }

  if (paymentInfo.policies && typeof paymentInfo.policies === "object") {
    const entries = Object.entries(paymentInfo.policies);
    if (entries.length > 0) {
      context += "POLÍTICAS DE PAGO:\n";
      entries.forEach(([key, val]) => {
        if (val && typeof val === "object") {
          const value = val.value ?? "";
          const description = val.description ?? "";
          context += `- ${key}: ${value}${description ? ` — ${description}` : ""}\n`;
        } else {
          context += `- ${key}: ${String(val)}\n`;
        }
      });
      context += "\n";
    }
  }

  if (Array.isArray(paymentInfo.requirements) && paymentInfo.requirements.length > 0) {
    context += "REQUISITOS:\n";
    paymentInfo.requirements.forEach((r) => (context += `- ${r}\n`));
    context += "\n";
  }

  return context;
};

/* ==========================================================
 * Optimización de prompt
 * ========================================================== */

export const optimizePrompt = (basePrompt, userMessage, context) => {
  // Limitar contexto para evitar prompts gigantes
  const maxContextLength = 1500;
  let optimizedContext = String(context ?? "");
  if (optimizedContext.length > maxContextLength) {
    optimizedContext =
      optimizedContext.substring(0, maxContextLength) +
      "...\n[INFORMACIÓN TRUNCADA]";
  }

  // Instrucciones adicionales
  let extra = "";
  const lower = String(userMessage || "").toLowerCase();
  if (lower.includes("precio")) {
    extra +=
      "\nSi mencionas precios, aclara que pueden variar y conviene confirmar.";
  }
  if (lower.includes("disponible") || lower.includes("disponibilidad")) {
    extra +=
      "\nSi mencionas disponibilidad, aclara que puede cambiar y conviene confirmar.";
  }

  return `${basePrompt}\n\n${optimizedContext}${extra}\n\nPregunta del usuario: ${userMessage}\n\nResponde de manera concisa pero completa, máximo 3 párrafos.`;
};
