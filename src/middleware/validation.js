// src/middleware/validation.js
import { body, param, query, checkSchema, validationResult } from "express-validator";

/* ===========================================================
   Helper común para devolver errores de express-validator
=========================================================== */
const handleValidationErrors = (req, res, next, code = "VALIDATION_ERROR") => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const mapped = errors.array().map((e) => ({
    field: e.path,
    message: e.msg,
    value: e.value,
  }));

  return res.status(400).json({
    error: "Datos de entrada inválidos",
    message: "Por favor revisa los datos enviados",
    validationErrors: mapped,
    code,
  });
};

/* ===========================================================
   Sanitización para mensajes de chat
=========================================================== */
export const sanitizeMessage = (message) => {
  if (typeof message !== "string") return "";
  return message
    .replace(/[\x00-\x1f\x7f]/g, "") // caracteres de control
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") // <script>...</script>
    .replace(/javascript:/gi, "") // URLs javascript:
    .replace(/on\w+\s*=/gi, "") // event handlers inline
    .trim();
};

/* ===========================================================
   VALIDACIONES CHAT (solo texto, express-validator)
=========================================================== */
/**
 * Valida el cuerpo del request de chat.
 * Deja los datos en req.validatedData y sanitiza message.
 */
export const validateChatRequest = [
  // message: string 1..1000
  body("message")
    .exists({ checkFalsy: true })
    .withMessage("El mensaje es requerido")
    .bail()
    .isString()
    .withMessage("El mensaje debe ser texto")
    .bail()
    .isLength({ min: 1, max: 1000 })
    .withMessage("El mensaje debe tener entre 1 y 1000 caracteres")
    .trim(),

  // userId: opcional, alfanumérico + _ -
  body("userId")
    .optional()
    .isString()
    .withMessage("El ID de usuario debe ser texto")
    .bail()
    .isLength({ min: 3, max: 50 })
    .withMessage("El ID de usuario debe tener entre 3 y 50 caracteres")
    .bail()
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage("El ID de usuario solo puede contener letras, números, guiones y guiones bajos"),

  // sessionId: opcional UUID
  body("sessionId").optional().isUUID().withMessage("El ID de sesión debe ser un UUID válido"),

  // context.previousMessages: array<string máx 500>, máx 5 elementos
  body("context.previousMessages")
    .optional()
    .isArray({ max: 5 })
    .withMessage("No se pueden enviar más de 5 mensajes previos"),
  body("context.previousMessages.*")
    .optional()
    .isString()
    .withMessage("Cada mensaje previo debe ser texto")
    .bail()
    .isLength({ max: 500 })
    .withMessage("Cada mensaje previo no puede exceder 500 caracteres"),

  // context.userPreferences.language: 'es' | 'en'
  body("context.userPreferences.language")
    .optional()
    .isIn(["es", "en"])
    .withMessage("El idioma debe ser 'es' o 'en'"),

  // context.userPreferences.responseLength: 'short' | 'medium' | 'long'
  body("context.userPreferences.responseLength")
    .optional()
    .isIn(["short", "medium", "long"])
    .withMessage("responseLength debe ser 'short', 'medium' o 'long'"),

  // Manejo de errores y normalización
  (req, res, next) => {
    // Devuelve errores si existen
    handleValidationErrors(req, res, next, "CHAT_VALIDATION_ERROR");
  },
  // Preparar req.validatedData y sanitizar message
  (req, _res, next) => {
    // express-validator no crea un "value" consolidado por default;
    // nos quedamos con body "limpio" (ya trimmeado) para mantener consistencia
    const { message, userId, sessionId, context } = req.body || {};
    const validated = { message, userId, sessionId, context };

    if (validated.message) {
      validated.message = sanitizeMessage(validated.message);
    }

    req.validatedData = validated;
    next();
  },
];

/* ===========================================================
   Middleware para validar Content-Type en endpoints POST/PUT
=========================================================== */
export const validateContentType = (expectedTypes = ["application/json"]) => {
  return (req, res, next) => {
    const contentType = req.headers["content-type"];
    if (!contentType) {
      return res.status(400).json({
        error: "Content-Type requerido",
        message: "Debe especificar el Content-Type del request",
        expectedTypes,
        code: "MISSING_CONTENT_TYPE",
      });
    }
    const isValid = expectedTypes.some((t) =>
      contentType.toLowerCase().includes(t.toLowerCase())
    );
    if (!isValid) {
      return res.status(415).json({
        error: "Content-Type no soportado",
        message: "El Content-Type del request no es válido",
        received: contentType,
        expectedTypes,
        code: "UNSUPPORTED_MEDIA_TYPE",
      });
    }
    next();
  };
};

/* ===========================================================
   VALIDACIONES PRODUCTOS (tus reglas originales)
=========================================================== */
export const validateProductoCreate = [
  body("nombre")
    .notEmpty()
    .withMessage("El nombre es requerido")
    .isLength({ min: 2, max: 100 })
    .withMessage("El nombre debe tener entre 2 y 100 caracteres"),
  body("precio")
    .isFloat({ min: 0 })
    .withMessage("El precio debe ser un número mayor o igual a 0"),
  body("stock")
    .isInt({ min: 0 })
    .withMessage("El stock debe ser un número entero mayor o igual a 0"),
  body("categoriaId")
    .optional()
    .isInt({ min: 1 })
    .withMessage("El ID de categoría debe ser un número entero positivo"),
  body("descripcion")
    .optional()
    .isLength({ max: 1000 })
    .withMessage("La descripción no puede exceder 1000 caracteres"),
  (req, res, next) => handleValidationErrors(req, res, next, "PRODUCT_CREATE_VALIDATION_ERROR"),
];

export const validateProductoUpdate = [
  body("nombre").optional().isLength({ min: 2, max: 100 }).withMessage("El nombre debe tener entre 2 y 100 caracteres"),
  body("precio").optional().isFloat({ min: 0 }).withMessage("El precio debe ser un número mayor o igual a 0"),
  body("stock").optional().isInt({ min: 0 }).withMessage("El stock debe ser un número entero mayor o igual a 0"),
  body("categoriaId").optional().isInt({ min: 1 }).withMessage("El ID de categoría debe ser un número entero positivo"),
  body("descripcion").optional().isLength({ max: 1000 }).withMessage("La descripción no puede exceder 1000 caracteres"),
  (req, res, next) => handleValidationErrors(req, res, next, "PRODUCT_UPDATE_VALIDATION_ERROR"),
];

export const validateProductoId = [
  param("id").isInt({ min: 1 }).withMessage("El ID debe ser un número entero positivo"),
  (req, res, next) => handleValidationErrors(req, res, next, "PRODUCT_ID_VALIDATION_ERROR"),
];

/* ===========================================================
   VALIDACIONES PAGINACIÓN (tus reglas originales)
=========================================================== */
export const validatePagination = [
  query("page").optional().isInt({ min: 1 }).withMessage("La página debe ser un número entero positivo"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("El límite debe ser un número entre 1 y 100"),
  (req, res, next) => handleValidationErrors(req, res, next, "PAGINATION_VALIDATION_ERROR"),
];

/* ===========================================================
   VALIDACIONES USUARIOS (tus reglas originales)
=========================================================== */
export const validateUsuarioCreate = [
  body("nombre").notEmpty().withMessage("El nombre es requerido").isLength({ min: 2, max: 50 }).withMessage("El nombre debe tener entre 2 y 50 caracteres"),
  body("email").isEmail().withMessage("Debe ser un email válido").normalizeEmail(),
  body("rolId").isInt({ min: 1 }).withMessage("El rol debe ser un número entero positivo"),
  (req, res, next) => handleValidationErrors(req, res, next, "USER_CREATE_VALIDATION_ERROR"),
];

/* ===========================================================
   VALIDACIONES CATEGORÍAS (tus reglas originales)
=========================================================== */
export const validateCategoriaCreate = [
  body("nombre").notEmpty().withMessage("El nombre es requerido").isLength({ min: 2, max: 100 }).withMessage("El nombre debe tener entre 2 y 100 caracteres"),
  body("descripcion").optional().isLength({ max: 1000 }).withMessage("La descripción no puede exceder 1000 caracteres"),
  (req, res, next) => handleValidationErrors(req, res, next, "CATEGORY_CREATE_VALIDATION_ERROR"),
];

export const validateCategoriaUpdate = [
  body("nombre").optional().isLength({ min: 2, max: 100 }).withMessage("El nombre debe tener entre 2 y 100 caracteres"),
  body("descripcion").optional().isLength({ max: 1000 }).withMessage("La descripción no puede exceder 1000 caracteres"),
  (req, res, next) => handleValidationErrors(req, res, next, "CATEGORY_UPDATE_VALIDATION_ERROR"),
];

export const validateCategoriaId = [
  param("id").isInt({ min: 1 }).withMessage("El ID debe ser un número entero positivo"),
  (req, res, next) => handleValidationErrors(req, res, next, "CATEGORY_ID_VALIDATION_ERROR"),
];
