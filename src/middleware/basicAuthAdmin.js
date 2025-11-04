// src/middleware/basicAuthAdmin.js
import { Buffer } from "node:buffer";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { Op } from "sequelize";
import Admin from "../models/Admin.js";

const DEBUG = process.env.ADMIN_AUTH_DEBUG === "1";
const dlog = (...a) => (DEBUG ? console.log("[ADMIN_AUTH]", ...a) : undefined);

/** Comparación tiempo-constante para texto plano */
function safeEqual(a = "", b = "") {
  const A = Buffer.from(String(a), "utf8");
  const B = Buffer.from(String(b), "utf8");
  if (A.length !== B.length) return false;
  return crypto.timingSafeEqual ? crypto.timingSafeEqual(A, B) : a === b;
}

function isBcryptHash(s = "") {
  return typeof s === "string" && /^\$2[aby]\$/.test(s);
}

async function verifyPassword(stored, plain) {
  const saved = String(stored ?? "");
  if (isBcryptHash(saved)) {
    try { return await bcrypt.compare(plain, saved); } catch { return false; }
  }
  return safeEqual(saved, plain);
}

function parseBasicAuth(req) {
  const hdr = req.headers.authorization || req.headers.Authorization || "";
  if (!hdr.startsWith("Basic ")) return null;
  try {
    const decoded = Buffer.from(hdr.slice(6), "base64").toString("utf8");
    const idx = decoded.indexOf(":");
    if (idx === -1) return null;
    const user = decoded.slice(0, idx).trim();
    const pass = decoded.slice(idx + 1);
    return { user, pass };
  } catch {
    return null;
  }
}

function isActive(v) {
  return v === true || v === 1 || v === "1" || v === "SI" || v === "si";
}

export async function requireAdminBasicAuth(req, res, next) {
  try {
    const creds = parseBasicAuth(req);
    if (!creds) {
      res.set("WWW-Authenticate", 'Basic realm="Admin Area"');
      return res.status(401).json({ success: false, message: "Falta Authorization Basic" });
    }

    let { user, pass } = creds;
    if (!user || !pass) {
      return res.status(401).json({ success: false, message: "Formato Basic inválido" });
    }

    // Normalización
    const normalized = user.trim().toLowerCase();
    dlog("Intento login:", normalized);

    // Buscar por email (lowercase) o por nombre (si querés permitirlo)
    const admin = await Admin.findOne({
      where: {
        [Op.or]: [
          { email: normalized },
          { nombre: normalized }, // opcional: login por nombre exacto (todo minúsculas)
        ],
        // Si tuvieras problemas con BOOLEAN vs tinyint, también podés filtrar así:
        // activo: { [Op.in]: [true, 1, "1"] },
      },
    });

    if (!admin) {
      dlog("Admin no encontrado:", normalized);
      return res.status(404).json({ success: false, message: "Admin no encontrado" });
    }

    if (!isActive(admin.activo)) {
      dlog("Admin inactivo:", normalized, "activo=", admin.activo);
      return res.status(403).json({ success: false, message: "Admin inactivo" });
    }

    const stored = admin.password ?? admin.pass ?? admin.clave ?? "";
    const ok = await verifyPassword(stored, pass);
    if (!ok) {
      dlog("Password inválida para:", normalized);
      return res.status(401).json({ success: false, message: "Credenciales inválidas" });
    }

    // Sanitizar y colgar en req
    const a = admin.toJSON ? admin.toJSON() : admin;
    const { password, pass: _p, clave, createdAt, updatedAt, ...safe } = a;

    req.admin = safe;
    req.adminId = safe.id ?? safe.idAdmin;

    dlog("Login OK:", req.adminId, safe.email);
    return next();
  } catch (err) {
    console.error("[requireAdminBasicAuth] Error:", err);
    return res.status(500).json({ success: false, message: "Error interno" });
  }
}
