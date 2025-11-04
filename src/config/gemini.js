// src/config/gemini.js
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// === Validar API key ===
if (!process.env.GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY no está configurada en las variables de entorno");
  process.exit(1);
}

// === Inicializar cliente ===
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// === Prompts de sistema usados por tus servicios ===
export const systemPrompts = {
  products:
    "Eres un asistente de una tienda de tortas. Responde sobre productos, sabores, tamaños y precios con tono claro y útil. Si hay precios, aclara que pueden variar.",
  shipping:
    "Eres el asistente de envíos de una tienda de tortas. Explica zonas, costos y tiempos con lenguaje sencillo. Aclara que la disponibilidad y tiempos pueden cambiar.",
  payments:
    "Eres el asistente de pagos de una tienda de tortas. Describe métodos disponibles, políticas, requisitos y comisiones cuando corresponda.",
  cakes:
    "Eres un diseñador de tortas personalizadas. Redacta descripciones creativas, profesionales y claras, proponiendo colores, tamaños y decoración.",
  general:
    "Eres un asistente amable para una tienda de tortas. Si puedes, guía al usuario hacia productos, envíos, pagos o tortas personalizadas.",
};

// === Configuración del modelo (solo TEXTO) ===
const modelConfig = {
  model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
  generationConfig: {
    temperature: 0.3,
    topP: 0.8,
    topK: 40,
    maxOutputTokens: parseInt(process.env.CHATBOT_MAX_RESPONSE_LENGTH || "500", 10),
  },
  safetySettings: [
    { category: "HARM_CATEGORY_HARASSMENT",        threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_HATE_SPEECH",       threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  ],
};

// === Obtener modelo ===
const getModel = () => genAI.getGenerativeModel(modelConfig);

/**
 * Normaliza la entrada para Gemini:
 * - string => prompt directo
 * - array de {role, content} => concatena como diálogo
 * - objeto con {contents} (formato API) => lo usa tal cual
 */
const normalizePrompt = (input) => {
  // Si ya viene en formato { contents: [...] } (SDK)
  if (input && typeof input === "object" && Array.isArray(input.contents)) {
    return { kind: "contents", value: input.contents };
  }

  // Si es string, úsalo directo
  if (typeof input === "string") {
    return { kind: "text", value: input };
  }

  // Si es array de mensajes { role, content }
  if (Array.isArray(input)) {
    const text = input
      .map((m) =>
        m.role === "user"
          ? `Usuario: ${m.content}`
          : m.role === "assistant"
          ? `Asistente: ${m.content}`
          : `Sistema: ${m.content}`
      )
      .join("\n");
    return { kind: "text", value: text };
  }

  // Fallback
  return { kind: "text", value: String(input || "") };
};

/**
 * generateText(input)
 * input: string | [{role, content}] | {contents:[...]} (formato SDK)
 * Devuelve: { success, text, usage }
 */
export const generateText = async (input) => {
  try {
    const norm = normalizePrompt(input);
    const model = getModel();

    let result;

    if (norm.kind === "contents") {
      // Formato nativo del SDK
      result = await model.generateContent({ contents: norm.value });
    } else {
      // Prompt como texto
      result = await model.generateContent(norm.value);
    }

    const response = await result.response;
    const text = (response.text() || "").trim();

    return {
      success: true,
      text,
      usage: {
        promptTokens: result.response?.usageMetadata?.promptTokenCount || 0,
        candidateTokens: result.response?.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: result.response?.usageMetadata?.totalTokenCount || 0,
      },
    };
  } catch (error) {
    console.error("Error generando texto (Gemini):", error?.message || error);

    let msg = "Error generando respuesta";
    const em = (error?.message || "").toUpperCase();
    if (em.includes("API_KEY")) msg = "Error de autenticación con Gemini";
    if (em.includes("QUOTA"))  msg = "Límite de cuota excedido";
    if (em.includes("SAFETY")) msg = "Contenido bloqueado por filtros de seguridad";

    return { success: false, error: msg, details: error?.message || String(error) };
  }
};

/**
 * Placeholder para imagen (tu geminiService lo invoca).
 * Si más adelante activas Imagen, reemplaza por la llamada real al modelo imagen.
 */
export const generateImage = async (_description) => {
  return {
    success: true,
    imageUrl:
      "https://via.placeholder.com/400x400/FFB6C1/000000?text=Torta+Personalizada",
  };
};

/**
 * Verificación rápida de conectividad con Gemini
 * Devuelve true/false (lo usa /api/status)
 */
export const testGeminiConnection = async () => {
  try {
    const model = getModel();
    const res = await model.generateContent("ping");
    const ok = Boolean(res?.response?.text());
    return ok;
  } catch (e) {
    console.error("Gemini ping error:", e?.message || e);
    return false;
  }
};
