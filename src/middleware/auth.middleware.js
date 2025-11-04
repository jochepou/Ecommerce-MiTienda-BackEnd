// vs/api/src/middleware/auth.middleware.js
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Usuario from "../models/Usuario.js";

// ===== ADMIN por BASIC =====
export function requireAdminBasic(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Basic ")) {
    return res.status(401).json({ success: false, message: "No autorizado, se requiere Basic" });
  }
  const b64 = header.split(" ")[1];
  const [email, password] = Buffer.from(b64, "base64").toString("utf8").split(":");

  const okEmail = email === process.env.ADMIN_EMAIL;
  const okPass  = password === process.env.ADMIN_PASSWORD;

  if (!okEmail || !okPass) {
    return res.status(401).json({ success: false, message: "Credenciales de admin inválidas" });
  }
  req.adminEmail = email;
  return next();
}

// ===== ADMIN por JWT (si alguna ruta lo usa) =====
export async function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No autorizado, no hay token" });
  }
  const token = header.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET); // { idAdmin }
    if (!payload?.idAdmin) {
      return res.status(401).json({ success: false, message: "Token inválido (falta idAdmin)" });
    }
    const admin = await Admin.findByPk(payload.idAdmin);
    if (!admin) return res.status(401).json({ success: false, message: "Admin no encontrado" });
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

// ===== USUARIO (JWT de usuario) =====
export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.usuario = await Usuario.findByPk(decoded.id, {
        attributes: { exclude: ["password"] },
      });
      if (!req.usuario) {
        return res.status(401).json({ success: false, message: "Usuario no encontrado" });
      }
      next();
    } catch {
      return res.status(401).json({ success: false, message: "Token inválido o expirado" });
    }
  } else {
    return res.status(401).json({ success: false, message: "No autorizado, no hay token" });
  }
};
