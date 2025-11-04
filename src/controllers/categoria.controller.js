// src/controllers/categoria.controller.js
import { Op } from "sequelize";
import Categoria from "../models/Categoria.js";
import Producto from "../models/Producto.js";  // si necesitas productos relacionados

// Obtener todas las categorías (con paginación, filtros y búsqueda)
export const getCategorias = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      activo = "true",
      search,
      sort = "createdAt",
      direction = "DESC",
    } = req.query;

    const offset = (page - 1) * limit;

    // Clausula where dinámica
    const whereClause = {};
    if (activo !== "all") {
      whereClause.activo = activo === "true";
    }

    if (search) {
      whereClause[Op.or] = [
        { nombre: { [Op.like]: `%${search}%` } },
        { descripcion: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Categoria.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sort, direction.toUpperCase()]],
    });

    res.status(200).json({
      success: true,
      message: "Categorías obtenidas correctamente",
      data: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        itemsPerPage: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error al obtener categorías:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener categorías",
      error: error.message,
    });
  }
};

// Obtener categoría por ID
export const getCategoriaById = async (req, res) => {
  try {
    const { id } = req.params;
    if (isNaN(id))
      return res.status(400).json({ success: false, message: "ID inválido" });

    const categoria = await Categoria.findOne({ where: { id, activo: true } });
    if (!categoria)
      return res.status(404).json({
        success: false,
        message: "Categoría no encontrada",
      });

    res.status(200).json({
      success: true,
      message: "Categoría encontrada",
      data: categoria,
    });
  } catch (error) {
    console.error("Error al obtener categoría:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener categoría",
      error: error.message,
    });
  }
};

// Obtener productos por categoría
export const getProductosByCategoria = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10, activo = "true", search } = req.query;
    const offset = (page - 1) * limit;

    if (isNaN(id))
      return res.status(400).json({ success: false, message: "ID inválido" });

    const categoria = await Categoria.findByPk(id);
    if (!categoria)
      return res.status(404).json({
        success: false,
        message: "Categoría no encontrada",
      });

    const whereClause = {idCategoria: id };
    if (activo !== "all") {
      whereClause.estado = activo === "true"; ;
    }
    if (search) {
      whereClause[Op.or] = [
        { nombre: { [Op.like]: `%${search}%` } },
        { descripcion: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Producto.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["id", "DESC"]],
    });

    res.status(200).json({
      success: true,
      message: "Productos obtenidos correctamente",
      data: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        itemsPerPage: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error al obtener productos por categoría:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener productos",
      error: error.message,
    });
  }
};

// Crear nueva categoría
export const createCategoria = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;

    if (!nombre || !nombre.trim())
      return res.status(400).json({ success: false, message: "El nombre de la categoría es obligatorio" });

    const idAdmin = req.idAdmin; // 👈 viene del middleware requireAdminAuth (B1)
    if (!idAdmin)
      return res.status(401).json({ success: false, message: "No autorizado" });

    // Evitar duplicados solo entre activas (compatibles con soft delete)
    const existe = await Categoria.findOne({ where: { nombre, activo: true } });
    if (existe)
      return res.status(400).json({ success: false, message: "Ya existe una categoría activa con ese nombre" });

    const nuevaCategoria = await Categoria.create({
      nombre: nombre.trim(),
      descripcion,
      activo: true,
      idAdmin, // 👈 persistimos el admin que la creó
    });

    res.status(201).json({
      success: true,
      message: "Categoría creada exitosamente",
      data: nuevaCategoria,
    });
  } catch (error) {
    console.error("Error al crear categoría:", error);
    res.status(500).json({ success: false, message: "Error al crear categoría", error: error.message });
  }
};


// Actualizar categoría
export const updateCategoria = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;

    if (isNaN(id))
      return res.status(400).json({ success: false, message: "ID inválido" });

    const categoria = await Categoria.findOne({ where: { id, activo: true } });
    if (!categoria)
      return res.status(404).json({
        success: false,
        message: "Categoría no encontrada",
      });

    if (nombre && nombre.trim() === "")
      return res.status(400).json({
        success: false,
        message: "El nombre no puede estar vacío",
      });

    if (nombre && nombre !== categoria.nombre) {
      const existe = await Categoria.findOne({ where: { nombre } });
      if (existe)
        return res.status(400).json({
          success: false,
          message: "Ya existe otra categoría con ese nombre",
        });
    }

    await categoria.update({ nombre, descripcion });

    res.status(200).json({
      success: true,
      message: "Categoría actualizada exitosamente",
      data: categoria,
    });
  } catch (error) {
    console.error("Error al actualizar categoría:", error);
    res.status(500).json({
      success: false,
      message: "Error al actualizar categoría",
      error: error.message,
    });
  }
};

// Eliminar categoría (soft delete)
export const deleteCategoria = async (req, res) => {
  try {
    const { id } = req.params;
    if (isNaN(id))
      return res.status(400).json({ success: false, message: "ID inválido" });

    const categoria = await Categoria.findOne({ where: { id, activo: true } });
    if (!categoria)
      return res.status(404).json({
        success: false,
        message: "Categoría no encontrada",
      });

    await categoria.update({ activo: false });

    res.status(200).json({
      success: true,
      message: "Categoría eliminada (soft delete)",
    });
  } catch (error) {
    console.error("Error al eliminar categoría:", error);
    res.status(500).json({
      success: false,
      message: "Error al eliminar categoría",
      error: error.message,
    });
  }
};
