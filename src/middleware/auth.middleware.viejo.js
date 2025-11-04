// vs/api/src/middleware/auth.middleware.js
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Usuario from "../models/Usuario.js";

// verifica el token con cualquiera de estos secretos
function verifyWithAnySecret(token) {
  const secrets = [
    process.env.JWT_SECRET,
    process.env.JWT_ADMIN_SECRET,
    process.env.JWT_SECRET_ADMIN,
  ].filter(Boolean);

  let lastErr;
  for (const s of secrets) {
    try {
      return jwt.verify(token, s); // retorna el payload si valida
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("No secrets");
}

/**
 * Requiere JWT de ADMIN.
 * Acepta payload con { idAdmin } o { id } o { sub }.
 * Valida con cualquiera de los secretos disponibles.
 */
export async function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No autorizado, no hay token" });
  }
  const token = header.split(" ")[1];

  try {
    const payload = verifyWithAnySecret(token);
    const adminId = payload?.idAdmin ?? payload?.id ?? payload?.sub;
    if (!adminId) {
      return res.status(401).json({ success: false, message: "Token inválido (sin id de admin)" });
    }

    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      return res.status(401).json({ success: false, message: "Admin no encontrado" });
    }
    if (typeof admin.activo !== "undefined" && admin.activo === false) {
      return res.status(401).json({ success: false, message: "Admin inactivo" });
    }

    req.admin = admin;
    req.idAdmin = admin.idAdmin ?? admin.id;
    next();
  } catch (e) {
    const msg = e.name === "TokenExpiredError" ? "Token expirado" : "Token inválido";
    return res.status(401).json({ success: false, message: msg });
  }
}

/**
 * Requiere JWT de USUARIO.
 * Acepta { id } o { sub } y valida con cualquiera de los secretos.
 */
export const protect = async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No autorizado, no hay token" });
  }
  const token = header.split(" ")[1];

  try {
    const decoded = verifyWithAnySecret(token);
    const userId = decoded?.id ?? decoded?.sub;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Token inválido (sin id de usuario)" });
    }

    const usuario = await Usuario.findByPk(userId, {
      attributes: { exclude: ["password"] },
    });
    if (!usuario) {
      return res.status(401).json({ success: false, message: "Usuario no encontrado" });
    }

    req.usuario = usuario;
    next();
  } catch (err) {
    const msg = err.name === "TokenExpiredError" ? "Token expirado" : "Token inválido";
    return res.status(401).json({ success: false, message: msg });
  }
};
