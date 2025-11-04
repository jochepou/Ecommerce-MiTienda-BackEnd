// api/src/routes/auth.routes.js
import { Router } from "express";
import jwt from "jsonwebtoken";
import Usuario from "../models/Usuario.js";
// En Node >=18 ya existe globalThis.fetch. Si usás Node 16, descomenta la siguiente línea:
// import fetch from "node-fetch";
import { generateTokens } from "../controllers/auth.controller.js";

const router = Router();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3000";

/* ============================================================================
 * Token "simple" (compat). OAuth (Google/GitHub) usa generateTokens (access+refresh)
 * ============================================================================ */
const crearToken = (usuario) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("Falta JWT_SECRET en api/.env");
  }
  return jwt.sign(
    { id: usuario.id, email: usuario.email, proveedor: usuario.proveedor },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

/* ===========================
 * REGISTER (signup)
 * =========================== */
router.post("/register", async (req, res) => {
  try {
    const { nombre, email, password, proveedor, proveedorId } = req.body;

    const existe = await Usuario.findOne({ where: { email } });
    if (existe) {
      return res.status(400).json({ success: false, message: "El email ya está registrado" });
    }

    const nuevo = await Usuario.create({
      nombre,
      email,
      password, // el modelo lo hashea en hooks
      proveedor: proveedor || "local",
      proveedorId: proveedorId || null,
    });

    const token = crearToken(nuevo);
    const { password: _omit, ...data } = nuevo.get({ plain: true });

    return res.status(201).json({
      success: true,
      message: "Usuario registrado correctamente",
      data,
      token,
    });
  } catch (err) {
    console.error("Error en register:", err);
    return res.status(500).json({ success: false, message: "Error en el servidor" });
  }
});

/* ===========================
 * LOGIN (email + password)
 * =========================== */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const usuario = await Usuario.findOne({ where: { email } });
    if (!usuario) {
      return res.status(404).json({ success: false, message: "Usuario no encontrado" });
    }

    const valido = await usuario.validarPassword(password);
    if (!valido) {
      return res.status(401).json({ success: false, message: "Credenciales inválidas" });
    }

    const token = crearToken(usuario);
    const { password: _omit, ...data } = usuario.get({ plain: true });

    return res.json({ success: true, message: "Login exitoso", data, token });
  } catch (err) {
    console.error("Error en login:", err);
    return res.status(500).json({ success: false, message: "Error en el servidor" });
  }
});

/* ===========================
 * REFRESH (token simple)
 * =========================== */
router.post("/refresh", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(401).json({ success: false, message: "Token faltante" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const usuario = await Usuario.findByPk(decoded.id);
    if (!usuario) return res.status(404).json({ success: false, message: "Usuario no encontrado" });

    const nuevoToken = crearToken(usuario);
    return res.json({ success: true, token: nuevoToken });
  } catch (err) {
    console.error("Error en refresh:", err);
    return res.status(401).json({ success: false, message: "Token inválido o expirado" });
  }
});

/* ===========================
 * GOOGLE LOGIN (con access_token del cliente)
 * Espera: { access_token }
 * Devuelve: { accessToken, refreshToken, usuario }
 * =========================== */
router.post("/google", async (req, res) => {
  try {
    const { access_token } = req.body;
    if (!access_token) {
      return res.status(400).json({ success: false, message: "Falta access_token" });
    }

    const resp = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!resp.ok) {
      const txt = await resp.text();
      console.error("Google userinfo ERROR:", resp.status, txt);
      return res.status(401).json({ success: false, message: "Token de Google inválido" });
    }

    const data = await resp.json();
    const { email, name, picture, sub, email_verified } = data;

    if (!email) return res.status(400).json({ success: false, message: "Google no devolvió email" });
    if (email_verified === false) {
      return res.status(400).json({ success: false, message: "El email de Google no está verificado" });
    }

    let usuario = await Usuario.findOne({ where: { email } });
    if (!usuario) {
      usuario = await Usuario.create({
        nombre: name || email.split("@")[0],
        email,
        password: null,
        proveedor: "google",
        proveedorId: sub || null,
        avatar: picture || null,
      });
    } else {
      let touched = false;
      if (!usuario.proveedor) { usuario.proveedor = "google"; touched = true; }
      if (!usuario.proveedorId && sub) { usuario.proveedorId = sub; touched = true; }
      if (!usuario.avatar && picture) { usuario.avatar = picture; touched = true; }
      if (touched) await usuario.save();
    }

    const { accessToken, refreshToken } = generateTokens(usuario);

    return res.json({
      success: true,
      message: "Login con Google OK",
      data: {
        accessToken,
        refreshToken,
        usuario: {
          id: usuario.id,
          nombre: usuario.nombre,
          email: usuario.email,
          proveedor: usuario.proveedor,
          avatar: usuario.avatar,
        },
      },
    });
  } catch (err) {
    console.error("Error en /auth/google:", err);
    return res.status(500).json({ success: false, message: "Error interno en Google Login" });
  }
});

/* ===========================
 * GITHUB OAUTH (redirect + callback)
 * Frontend usa: href `${VITE_API_URL}/auth/github`
 * =========================== */

/** GET /api/auth/github → redirige a GitHub */
router.get("/github", (req, res) => {
  try {
    const { GITHUB_CLIENT_ID } = process.env;
    if (!GITHUB_CLIENT_ID || GITHUB_CLIENT_ID.includes("tu_github_id")) {
      return res
        .status(500)
        .send("Config faltante: GITHUB_CLIENT_ID real en api/.env y reiniciar servidor.");
    }
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      scope: "read:user user:email",
      redirect_uri: `${API_BASE_URL}/api/auth/github/callback`,
      // state opcional para CSRF: new Date().getTime().toString()
    });
    return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  } catch (err) {
    console.error("Error en /auth/github:", err);
    return res.status(500).send("Error interno en GitHub OAuth");
  }
});

/** GET /api/auth/github/callback → exchange code → perfil → crear/login → redirige al frontend */
router.get("/github/callback", async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) return res.status(400).send("Missing code");

    // 1) Intercambiar code por access_token (GitHub)
    const tokenResp = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${API_BASE_URL}/api/auth/github/callback`,
      }),
    });
    const tokenJson = await tokenResp.json();
    if (!tokenResp.ok || !tokenJson.access_token) {
      console.error("GitHub token error:", tokenJson);
      return res.status(401).send("GitHub token exchange failed");
    }
    const ghAccessToken = tokenJson.access_token;

    // 2) Obtener perfil
    const uResp = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${ghAccessToken}`, "User-Agent": "vs-app" },
    });
    const ghUser = await uResp.json();
    if (!uResp.ok) {
      console.error("GitHub user error:", ghUser);
      return res.status(401).send("GitHub user fetch failed");
    }

    // 3) Obtener email (a veces viene vacío)
    let email = ghUser.email || null;
    if (!email) {
      const eResp = await fetch("https://api.github.com/user/emails", {
        headers: { Authorization: `Bearer ${ghAccessToken}`, "User-Agent": "vs-app" },
      });
      const emails = await eResp.json();
      if (Array.isArray(emails)) {
        const primary = emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified);
        email = primary?.email || null;
      }
    }
    if (!email) return res.status(400).send("No email from GitHub");

    // 4) Buscar/crear usuario local
    let usuario = await Usuario.findOne({ where: { email } });
    if (!usuario) {
      usuario = await Usuario.create({
        nombre: ghUser.name || ghUser.login || email.split("@")[0],
        email,
        password: null,
        proveedor: "github",
        proveedorId: String(ghUser.id),
      });
    } else {
      let touched = false;
      if (!usuario.proveedor) { usuario.proveedor = "github"; touched = true; }
      if (!usuario.proveedorId && ghUser.id) { usuario.proveedorId = String(ghUser.id); touched = true; }
      if (touched) await usuario.save();
    }

    // 5) Emitir tokens propios
    const { accessToken, refreshToken } = generateTokens(usuario);

    // 6) Redirigir al frontend con los datos mínimos (tu OAuthCallback.jsx los lee)
    const q = new URLSearchParams({
      accessToken,
      refreshToken: refreshToken || "",
      nombre: usuario.nombre || "",
      email: usuario.email || "",
      proveedor: usuario.proveedor || "github",
    });
    return res.redirect(`${FRONTEND_URL}/oauth/callback?${q.toString()}`);
  } catch (err) {
    console.error("GitHub OAuth callback error:", err);
    return res.status(500).send("Internal error in GitHub OAuth");
  }
});

export default router;
