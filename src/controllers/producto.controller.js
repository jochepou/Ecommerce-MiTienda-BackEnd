// src/controllers/producto.controller.js
import { Producto } from "../models/index.js";
import { Op } from "sequelize";

/* =========================
 * Obtener productos (con filtros)
 * ========================= */
export const obtenerProductos = async (req, res) => {
  try {
    const {
      q,                // texto a buscar en nombre/descripcion
      categoriaId,      // id de categoría (singular en DB: idCategoria)
      pmin = 0,         // precio mínimo
      pmax = 5000,      // precio máximo
      descuento,        // "true" | undefined  -> oferta=true OR descuento>0
      page = 1,
      limit = 100,
    } = req.query;

    const where = {
      // rango de precio
      precioUnitario: {
        [Op.between]: [Number(pmin) || 0, Number(pmax) || 999999999],
      },
    };

    // búsqueda por texto (nombre o descripción)
    if (q && String(q).trim() !== "") {
      const term = q.trim();
      where[Op.or] = [
        { nombre: { [Op.like]: `%${term}%` } },
        { descripcion: { [Op.like]: `%${term}%` } },
      ];
    }

    // categoría (⚠️ columna real en DB: idCategoria)
    if (categoriaId) {
      const val = Number(categoriaId);
      if (!Number.isNaN(val)) where.idCategoria = val;
    }

    // solo con descuento/oferta
    if (String(descuento) === "true") {
      where[Op.and] = (where[Op.and] || []).concat([
        { [Op.or]: [{ oferta: true }, { descuento: { [Op.gt]: 0 } }] },
      ]);
    }

    const rows = await Producto.findAll({
      where,
      order: [["id", "DESC"]],
      limit: Number(limit) || 100,
      offset: (Number(page) - 1) * (Number(limit) || 100),
    });

    return res.status(200).json(rows);
  } catch (error) {
    console.error("Error al obtener productos:", error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

/* =========================
 * Obtener producto por ID
 * ========================= */
export const obtenerProductoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ message: "Producto no encontrado" });
    return res.status(200).json(producto);
  } catch (error) {
    console.error("Error al obtener el producto:", error);
    return res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

/* =========================
 * Productos en oferta
 * ========================= */
export const obtenerProductosEnOferta = async (_req, res) => {
  try {
    const productosEnOferta = await Producto.findAll({ where: { oferta: true } });
    return res.status(200).json(productosEnOferta);
  } catch (error) {
    console.error("Error al obtener productos en oferta:", error);
    return res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

/* =========================
 * Productos con descuento > 50%
 * ========================= */
export const obtenerProductosConDescuento = async (_req, res) => {
  try {
    const productosConDescuento = await Producto.findAll({
      where: { descuento: { [Op.gt]: 50 } },
    });
    return res.status(200).json(productosConDescuento);
  } catch (error) {
    console.error("Error al obtener productos con alto descuento:", error);
    return res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

/* =========================
 * Crear producto
 * ========================= */
export const crearProducto = async (req, res) => {
  try {
    const nuevoProducto = await Producto.create(req.body);
    return res.status(201).json(nuevoProducto);
  } catch (error) {
    console.error("Error al crear producto:", error);
    if (error.name === "SequelizeValidationError" || error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({
        message: "Error de validación",
        errors: error.errors.map((e) => e.message),
      });
    }
    return res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

/* =========================
 * Actualizar producto
 * ========================= */
export const actualizarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ message: "Producto no encontrado para actualizar" });
    const actualizado = await producto.update(req.body);
    return res.status(200).json(actualizado);
  } catch (error) {
    console.error("Error al actualizar producto:", error);
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({
        message: "Error de validación",
        errors: error.errors.map((e) => e.message),
      });
    }
    return res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

/* =========================
 * Eliminar producto
 * ========================= */
export const eliminarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Producto.destroy({ where: { id } });
    if (resultado === 0) return res.status(404).json({ message: "Producto no encontrado para eliminar" });
    return res.status(200).json({ message: "Producto eliminado exitosamente" });
  } catch (error) {
    console.error("Error al eliminar producto:", error);
    return res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};
