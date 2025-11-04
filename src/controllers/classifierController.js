// src/controllers/classifierController.js
import { generateText } from "../config/gemini.js";

const normalize = (s = "") =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s\-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export const categoryKeywords = {
  productos: [
    // categorías
    "teclado", "teclados", "smartphone", "celular", "notebook", "laptop",
    "auricular", "auriculares", "headphones",
    // marcas/modelos de tu base
    "logitech", "g915", "samsung", "galaxy", "s21",
    "lenovo", "thinkpad", "x1", "carbon", "sony", "wh-1000xm4", "wh1000xm4",
    // acciones / consultas comunes
    "tenes", "tienes", "tienen", "venden", "venta", "comprar", "hay",
    // atributos
    "precio", "precios", "stock", "caracteristicas", "especificaciones", "descripcion",
    "inalambrico", "bluetooth", "switches", "mecanico", "cancelacion de ruido",
  ],
  envios: [
    "envio", "envios", "entrega", "delivery", "domicilio", "zona",
    "cobertura", "cuando", "tiempo", "horario", "costo", "precio envio",
    "retirar", "retiro", "pickup", "logistica", "transporte",
  ],
  medios_pagos: [
    "pago", "pagos", "pagar", "tarjeta", "credito", "debito",
    "mercado pago", "transferencia", "efectivo", "factura", "facturacion",
    "cuotas", "seña", "anticipo", "promocion", "descuento",
  ],
};

const invalidPatterns = [
  /^(hola|hi|hello|hey|buenas|qué tal)\!?$/i,
  /^(adios|chau|bye)$/i,
  /^gracias!?$/i,
  /^\w{1,2}$/i,
  /^[0-9]+$/i,
  /^[!@#$%^&*(),.?":{}|<>]+$/i,
];

export const classifyMessage = async (message, useAI = false) => {
  const norm = normalize(message);
  if (!norm) {
    return {
      category: "pregunta_no_valida",
      confidence: 0.9,
      reason: "Mensaje vacío",
      suggestions: [
        'Productos: "¿Tienen Logitech G915?"',
        'Envíos: "¿Hacen envíos a Rosario?"',
        'Pagos: "¿Aceptan Mercado Pago?"',
      ],
    };
  }

  if (invalidPatterns.some((re) => re.test(norm))) {
    return { category: "pregunta_no_valida", confidence: 0.9, reason: "Saludo o mensaje corto" };
  }

  const tokens = norm.split(" ");
  const scores = { productos: 0, envios: 0, medios_pagos: 0 };
  const matches = { productos: [], envios: [], medios_pagos: [] };

  for (const [cat, kws] of Object.entries(categoryKeywords)) {
    for (const kw of kws) {
      const re = new RegExp(`\\b${kw.replace(/\s+/g, "\\s+")}\\b`, "i");
      if (re.test(norm)) {
        scores[cat] += kw.length > 6 ? 1.2 : 1.0;
        matches[cat].push(kw);
      }
    }
    // normalización suave por cantidad de keywords
    scores[cat] = scores[cat] / Math.max(10, categoryKeywords[cat].length);
  }

  let best = { cat: "pregunta_no_valida", score: 0 };
  for (const [cat, score] of Object.entries(scores)) {
    if (score > best.score) best = { cat, score };
  }

  if (best.score > 0) {
    return {
      category: best.cat,
      confidence: Math.min(0.99, 0.4 + best.score * 0.5),
      keywordMatches: matches[best.cat],
      allScores: scores,
      reason: "Palabras clave",
    };
  }

  if (useAI) {
    // Fallback IA simple
    const sys = `Clasifica el mensaje en: productos | envios | medios_pagos | pregunta_no_valida. Responde solo la categoría.`;
    const out = await generateText([{ role: "system", content: sys }, { role: "user", content: norm }]);
    const cat = (out.text || "").trim().toLowerCase();
    const valid = ["productos", "envios", "medios_pagos", "pregunta_no_valida"];
    if (valid.includes(cat)) {
      return { category: cat, confidence: 0.7, reason: "IA" };
    }
  }

  return { category: "pregunta_no_valida", confidence: 0.6, reason: "Sin coincidencias" };
};
