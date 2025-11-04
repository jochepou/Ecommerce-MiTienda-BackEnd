// src/middleware/cors.js (ESM)
import cors from 'cors';

// ⚠️ CONFIGURACIÓN ABIERTA: permite todos los orígenes.
// Para producción, considera restringir (ver comentario al final).
export const corsOptions = {
  origin: true, // Permite TODOS los orígenes
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control',
    'X-API-Key',
  ],
  exposedHeaders: ['X-Total-Count', 'X-Rate-Limit-Remaining', 'X-Rate-Limit-Reset'],
  credentials: false, // No se usan cookies en este chatbot
  preflightContinue: false,
  optionsSuccessStatus: 204, // Navegadores legacy
  maxAge: 86400, // 24h de cache del preflight
};

// Middleware CORS ya configurado
const corsMiddleware = cors(corsOptions);

// Utilidades (compatibilidad con tu código existente)
export const addAllowedOrigin = (origin) => {
  console.log(`ℹ️ CORS permite todos los orígenes. "${origin}" ya está permitido.`);
};

export const removeAllowedOrigin = (origin) => {
  console.log(`ℹ️ CORS permite todos los orígenes. No se puede remover "${origin}".`);
};

export const getAllowedOrigins = () => ['*']; // Indica que todos los orígenes están permitidos

// Export default del middleware (lo usás como app.use(corsMiddleware))
export default corsMiddleware;

/*
💡 Sugerencia para PROD (restringir orígenes):
- Cambia origin: true por una función que valide contra una lista permitida.
  Ejemplo rápido:

const allowed = (process.env.CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

export const corsOptions = {
  origin: (origin, cb) => {
    if (!origin || allowed.length === 0 || allowed.includes(origin)) return cb(null, true);
    return cb(new Error(`Origen no permitido por CORS: ${origin}`));
  },
  ...
};

*/
