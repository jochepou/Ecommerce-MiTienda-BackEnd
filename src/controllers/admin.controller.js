import { Admin } from "../models/index.js";

// --- GET /api/admins (Obtener todos los admins) ---
export const obtenerAdmins = async (req, res) => {
  try {
    const admins = await Admin.findAll({
      attributes: { exclude: ["password"] }
    });
    res.status(200).json(admins);
  } catch (error) {
    console.error("Error al obtener admins:", error);
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

// --- GET /api/admins/:id (Obtener un admin por ID) ---
export const obtenerAdminPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const admin = await Admin.findByPk(id, {
      attributes: { exclude: ["password"] }
    });
    if (admin) {
      res.status(200).json(admin);
    } else {
      res.status(404).json({ message: "Admin no encontrado" });
    }
  } catch (error) {
    console.error(`Error al obtener Admin con id ${req.params.id}:`, error);
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

// --- POST /api/admins (Crear un nuevo admin) ---
export const crearAdmin = async (req, res) => {
  try {
    const { nombre, password, puesto, fechaInicio, email } = req.body;

    if (!nombre || !password || !email) {
      return res.status(400).json({ message: "Los campos nombre, password y email son obligatorios" });
    }

    const nuevoAdmin = await Admin.create({
      nombre,
      password, // ⚠️ se guarda tal cual (sin hash, solo para pruebas)
      puesto,
      fechaInicio,
      email,
    });

    const { password: _, ...adminSinPassword } = nuevoAdmin.toJSON();
    res.status(201).json(adminSinPassword);
  } catch (error) {
    console.error("Error al crear Admin:", error);
    if (error.name === "SequelizeValidationError" || error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({
        message: "Error de validación",
        errors: error.errors.map((e) => e.message),
      });
    }
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

// --- PUT /api/admins/:id (Actualizar un admin existente) ---
export const actualizarAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const admin = await Admin.findByPk(id);
    if (admin) {
      const actualizado = await admin.update(req.body);
      const { password: _, ...adminSinPassword } = actualizado.toJSON();
      res.status(200).json(adminSinPassword);
    } else {
      res.status(404).json({ message: "Admin no encontrado para actualizar" });
    }
  } catch (error) {
    console.error("Error al actualizar Admin:", error);
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({
        message: "Error de validación",
        errors: error.errors.map((e) => e.message),
      });
    }
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

// --- DELETE /api/admins/:id (Eliminar un admin) ---
export const eliminarAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Admin.destroy({ where: { id } });
    if (resultado > 0) {
      res.status(200).json({ message: "Admin eliminado exitosamente" });
    } else {
      res.status(404).json({ message: "Admin no encontrado para eliminar" });
    }
  } catch (error) {
    console.error("Error al eliminar Admin:", error);
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};
