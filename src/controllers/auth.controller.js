import Usuario from "../models/Usuario.js";
import Admin from "../models/Admin.js";
import jwt from "jsonwebtoken";

/* ============================================================
   🔐 TOKENS USUARIO (payload { id })
============================================================ */
export const generateTokens = (usuario) => {
  const accessToken = jwt.sign(
    { id: usuario.id },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
  const refreshToken = jwt.sign(
    { id: usuario.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
  return { accessToken, refreshToken };
};

/* ============================================================
   🔐 TOKENS ADMIN (payload { idAdmin })
============================================================ */
export const generateAdminTokens = (admin) => {
  const idAdmin = admin.idAdmin ?? admin.id;
  const accessToken = jwt.sign(
    { idAdmin },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
  const refreshToken = jwt.sign(
    { idAdmin },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
  return { accessToken, refreshToken };
};

/* ============================================================
   📝 REGISTRO USUARIO
============================================================ */
export const register = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    let usuario = await Usuario.findOne({ where: { email } });

    if (usuario) {
      if (!usuario.password) {
        usuario.password = password; // se encripta en el hook del modelo
        usuario.proveedor = "local";
        if (nombre && !usuario.nombre) usuario.nombre = nombre;
        await usuario.save();

        const tokens = generateTokens(usuario);
        return res.status(200).json({
          success: true,
          message: "Usuario convertido a local exitosamente",
          data: tokens,
        });
      } else {
        return res.status(400).json({
          success: false,
          message: "El email ya está registrado con una contraseña",
        });
      }
    }

    usuario = await Usuario.create({
      nombre,
      email,
      password,
      proveedor: "local",
    });

    const tokens = generateTokens(usuario);
    res.status(201).json({
      success: true,
      message: "Usuario registrado exitosamente",
      data: tokens,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Error al registrar usuario",
    });
  }
};

/* ============================================================
   🔑 LOGIN USUARIO
============================================================ */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ where: { email } });
    if (!usuario)
      return res
        .status(401)
        .json({ success: false, message: "Credenciales incorrectas" });

    const isValid = await usuario.validarPassword(password);
    if (!isValid)
      return res
        .status(401)
        .json({ success: false, message: "Credenciales incorrectas" });

    if (usuario.proveedor !== "local") {
      usuario.proveedor = "local";
      await usuario.save();
    }

    const tokens = generateTokens(usuario);
    res.json({ success: true, message: "Login exitoso", data: tokens });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error en login" });
  }
};

/* ============================================================
   ♻️ REFRESH TOKEN USUARIO
============================================================ */
export const refreshToken = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token)
      return res
        .status(401)
        .json({ success: false, message: "Token no proporcionado" });

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const usuario = await Usuario.findByPk(decoded.id);
    if (!usuario)
      return res
        .status(401)
        .json({ success: false, message: "Usuario no encontrado" });

    const tokens = generateTokens(usuario);
    res.json({ success: true, message: "Token refrescado", data: tokens });
  } catch (err) {
    console.error(err);
    res
      .status(401)
      .json({ success: false, message: "Token inválido o expirado" });
  }
};

/* ============================================================
   👑 LOGIN ADMIN
============================================================ */
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ where: { email } });
    if (!admin)
      return res
        .status(401)
        .json({ success: false, message: "Credenciales incorrectas" });

    const ok = typeof admin.validarPassword === "function"
      ? await admin.validarPassword(password)
      : false;
    if (!ok)
      return res
        .status(401)
        .json({ success: false, message: "Credenciales incorrectas" });

    const tokens = generateAdminTokens(admin);
    res.json({ success: true, message: "Login admin exitoso", data: tokens });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error en login admin" });
  }
};

/* ============================================================
   ♻️ REFRESH TOKEN ADMIN
============================================================ */
export const refreshAdminToken = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token)
      return res
        .status(401)
        .json({ success: false, message: "Token no proporcionado" });

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const admin = await Admin.findByPk(decoded.idAdmin);
    if (!admin)
      return res
        .status(401)
        .json({ success: false, message: "Admin no encontrado" });

    const tokens = generateAdminTokens(admin);
    res.json({ success: true, message: "Token admin refrescado", data: tokens });
  } catch (err) {
    console.error(err);
    res
      .status(401)
      .json({ success: false, message: "Token inválido o expirado" });
  }
};
