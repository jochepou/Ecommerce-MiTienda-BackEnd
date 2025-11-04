import { Proveedor } from "../models/index.js";

// --- Obtener todos los proveedores ---
export const obtenerProveedores = async (req, res) => {
  try {
    const proveedores = await Proveedor.findAll();
    res.status(200).json(proveedores);
  } catch (error) {
    console.error("Error al obtener proveedores:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Obtener proveedor por ID ---
export const obtenerProveedorPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const proveedor = await Proveedor.findByPk(id);
    if (proveedor) {
      res.status(200).json(proveedor);
    } else {
      res.status(404).json({ message: 'Proveedor no encontrado' });
    }
  } catch (error) {
    console.error("Error al obtener proveedor:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Crear proveedor ---
export const crearProveedor = async (req, res) => {
  try {
    const nuevoProveedor = await Proveedor.create(req.body);
    res.status(201).json(nuevoProveedor);
  } catch (error) {
    console.error("Error al crear proveedor:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Actualizar proveedor ---
export const actualizarProveedor = async (req, res) => {
  try {
    const { id } = req.params;
    const proveedor = await Proveedor.findByPk(id);
    if (proveedor) {
      const actualizado = await proveedor.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'Proveedor no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar proveedor:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Eliminar proveedor ---
export const eliminarProveedor = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Proveedor.destroy({ where: { id } });
    if (resultado > 0) {
      res.status(200).json({ message: 'Proveedor eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'Proveedor no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar proveedor:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};
