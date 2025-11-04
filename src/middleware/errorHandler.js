// src/middleware/errorHandler.js
export const createError = (message, status = 500, code = 'INTERNAL_ERROR') => {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
};

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Middleware final de errores (dejar al final del app)
export const errorHandler = (err, _req, res, _next) => {
  console.error('💥 Error:', err);
  const status = err.status || 500;
  const payload = {
    success: false,
    error: err.message || 'Error interno del servidor',
    code: err.code || 'INTERNAL_ERROR',
  };
  if (process.env.NODE_ENV === 'development') {
    payload.stack = err.stack;
  }
  res.status(status).json(payload);
};
