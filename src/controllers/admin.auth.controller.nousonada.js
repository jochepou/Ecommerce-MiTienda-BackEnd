import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";

// Para no exponer el password en las respuestas
function toSafeAdmin(admin) {
  return {
    idAdmin: admin.idAdmin,      // <-- usar idAdmin
    email: admin.email,
    nombre: admin.nombre,
    puesto: admin.puesto,
    fechaInicio: admin.fechaInicio,
  };
}

// (DEV) Registrar un admin rápido — quitalo en prod
export async function adminRegisterDev(req, res) {
  try {
    const { email, password, nombre, puesto, fechaInicio } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email y password son obligatorios" });
    }

    const exists = await Admin.findOne({ where: { email } });
    if (exists) return res.status(409).json({ message: "Email ya registrado" });

    const hash = await bcrypt.hash(password, 10);

    const admin = await Admin.create({
      email,
      passwordHash: hash,         // <-- atributo correcto del modelo
      nombre: nombre ?? null,
      puesto: puesto ?? "ADMIN",
      fechaInicio: fechaInicio ?? new Date(),
    });

    return res.status(201).json(toSafeAdmin(admin));
  } catch (e) {
    return res.status(500).json({ message: "Error al registrar admin", error: e.message });
  }
}

// Login → devuelve token con { idAdmin }
export async function adminLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email y password son obligatorios" });

    const admin = await Admin.findOne({ where: { email } });
    if (!admin) return res.status(401).json({ message: "Credenciales inválidas" });

    const ok = await bcrypt.compare(password, admin.passwordHash || ""); // <-- comparar contra passwordHash
    if (!ok) return res.status(401).json({ message: "Credenciales inválidas" });

    const token = jwt.sign(
      { idAdmin: admin.idAdmin },   // <-- usar idAdmin
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({ token, admin: toSafeAdmin(admin) });
  } catch (e) {
    return res.status(500).json({ message: "Error al iniciar sesión", error: e.message });
  }
}

// /me → devuelve el admin del token (o null)
export async function adminMe(req, res) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : null;
  if (!token) return res.json({ admin: null });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET); // { idAdmin }
    const admin = await Admin.findByPk(payload.idAdmin);
    if (!admin) return res.json({ admin: null });
    return res.json({ admin: toSafeAdmin(admin) });
  } catch {
    return res.json({ admin: null });
  }
}
