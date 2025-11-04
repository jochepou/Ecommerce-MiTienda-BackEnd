import Usuario from "../models/Usuario.js";
import bcrypt from "bcrypt";

// ------- Helpers -------
const ATTR_PUBLIC = ["id", "nombre", "email", "proveedor", "proveedorId", "createdAt"];

const mapSequelizeError = (err) => {
  if (err?.name === "SequelizeValidationError" || err?.name === "SequelizeUniqueConstraintError") {
    return {
      status: 400,
      body: {
        success: false,
        message: "Error de validación",
        errors: err.errors?.map(e => e.message) ?? [err.message],
      },
    };
  }
  return {
    status: 500,
    body: { success: false, message: "Error interno del servidor", error: err.message },
  };
};

const buildWhereFromQuery = (query, omit = []) => {
  const where = {};
  for (const [k, v] of Object.entries(query)) {
    if (omit.includes(k)) continue;
    if (v !== undefined && v !== "") where[k] = v;
  }
  return where;
};

const parseAttrs = (fields) => {
  if (!fields) return ATTR_PUBLIC;
  // ?fields=id,nombre,email
  return fields.split(",").map(f => f.trim()).filter(Boolean);
};

// ------- Auth / Perfil -------
// Requiere un middleware previo que ponga req.usuario (p.ej. al verificar el JWT)
export const perfilController = async (req, res) => {
  // Solo exponemos campos públicos del usuario autenticado
  const usuario = req.usuario;
  if (!usuario) return res.status(401).json({ success: false, message: "No autenticado" });

  const data = ATTR_PUBLIC.reduce((acc, k) => {
    if (usuario[k] !== undefined) acc[k] = usuario[k];
    return acc;
  }, {});
  return res.json({ success: true, data });
};

// ------- LISTAR (con paginación + filtros + selección de atributos) -------
export const getUsuarios = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      orderBy = "createdAt",
      orderDir = "DESC",
      fields, // ej: ?fields=id,nombre,email
      ...rawFilters
    } = req.query;

    const attributes = parseAttrs(fields);
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 200);
    const where = buildWhereFromQuery(rawFilters, ["include"]);

    const { rows, count } = await Usuario.findAndCountAll({
      attributes,
      where,
      order: [[orderBy, String(orderDir).toUpperCase() === "ASC" ? "ASC" : "DESC"]],
      limit: pageSize,
      offset: (pageNum - 1) * pageSize,
    });

    res.json({
      success: true,
      data: rows,
      meta: {
        page: pageNum,
        limit: pageSize,
        total: count,
        totalPages: Math.ceil(count / pageSize),
      },
    });
  } catch (err) {
    console.error("Error al obtener usuarios:", err);
    const { status, body } = mapSequelizeError(err);
    res.status(status).json(body);
  }
};

// ------- OBTENER POR ID (con selección de atributos) -------
export const getUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const attributes = parseAttrs(req.query?.fields);
    const usuario = await Usuario.findByPk(id, { attributes });
    if (!usuario) return res.status(404).json({ success: false, message: "Usuario no encontrado" });
    res.json({ success: true, data: usuario });
  } catch (err) {
    console.error("Error al obtener usuario:", err);
    const { status, body } = mapSequelizeError(err);
    res.status(status).json(body);
  }
};

// ------- CREAR (hashea password si viene) -------
export const crearUsuario = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (payload.password) {
      const saltRounds = 10;
      payload.password = await bcrypt.hash(payload.password, saltRounds);
    }
    const nuevo = await Usuario.create(payload);
    // no devolver password
    const { password, ...safe } = nuevo.get({ plain: true });
    res.status(201).json({ success: true, data: safe });
  } catch (err) {
    console.error("Error al crear usuario:", err);
    const { status, body } = mapSequelizeError(err);
    res.status(status).json(body);
  }
};

// ------- ACTUALIZAR (hashea password si se actualiza) -------
export const actualizarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const usuario = await Usuario.findByPk(id);
    if (!usuario) return res.status(404).json({ success: false, message: "Usuario no encontrado para actualizar" });

    const updates = { ...req.body };
    if (updates.password) {
      const saltRounds = 10;
      updates.password = await bcrypt.hash(updates.password, saltRounds);
    }

    await usuario.update(updates);
    const { password, ...safe } = usuario.get({ plain: true });
    res.json({ success: true, data: safe });
  } catch (err) {
    console.error("Error al actualizar usuario:", err);
    const { status, body } = mapSequelizeError(err);
    res.status(status).json(body);
  }
};

// ------- ELIMINAR -------
export const eliminarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Usuario.destroy({ where: { id } });
    if (!deleted) return res.status(404).json({ success: false, message: "Usuario no encontrado para eliminar" });
    res.json({ success: true, message: "Usuario eliminado exitosamente" });
  } catch (err) {
    console.error("Error al eliminar usuario:", err);
    const { status, body } = mapSequelizeError(err);
    res.status(status).json(body);
  }
};
