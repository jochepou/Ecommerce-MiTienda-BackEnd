import { PedidoxProducto, Pedido, Producto } from "../models/index.js";

// --- Obtener todos los PedidoxProducto ---
export const obtenerPedidoxProductos = async (req, res) => {
  try {
    const pedidoxproductos = await PedidoxProducto.findAll({
      include: [
        { model: Pedido },
        { model: Producto }
      ]
    });
    res.status(200).json(pedidoxproductos);
  } catch (error) {
    console.error("Error al obtener PedidoxProducto:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Obtener PedidoxProducto por ID ---
export const obtenerPedidoxProductoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const pedidoxproducto = await PedidoxProducto.findByPk(id, {
      include: [
        { model: Pedido },
        { model: Producto }
      ]
    });
    if (pedidoxproducto) {
      res.status(200).json(pedidoxproducto);
    } else {
      res.status(404).json({ message: 'PedidoxProducto no encontrado' });
    }
  } catch (error) {
    console.error(`Error al obtener PedidoxProducto con id ${req.params.id}:`, error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Crear un nuevo PedidoxProducto ---
export const crearPedidoxProducto = async (req, res) => {
  try {
    const { idPedido, idProducto, cantidad, precioUnitario } = req.body;

    if (!idPedido || !idProducto || !cantidad || !precioUnitario) {
      return res.status(400).json({ message: "idPedido, idProducto, cantidad y precioUnitario son obligatorios" });
    }

    const total = cantidad * precioUnitario;

    const nuevoPedidoxProducto = await PedidoxProducto.create({
      idPedido,
      idProducto,
      cantidad,
      precioUnitario,
      total
    });

    res.status(201).json(nuevoPedidoxProducto);
  } catch (error) {
    console.error("Error al crear PedidoxProducto:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Actualizar PedidoxProducto existente ---
export const actualizarPedidoxProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const pedidoxproducto = await PedidoxProducto.findByPk(id);

    if (!pedidoxproducto) {
      return res.status(404).json({ message: 'PedidoxProducto no encontrado para actualizar' });
    }

    const { cantidad, precioUnitario } = req.body;

    let updatedData = { ...req.body };
    if (cantidad && precioUnitario) {
      updatedData.total = cantidad * precioUnitario;
    } else if (cantidad) {
      updatedData.total = cantidad * pedidoxproducto.precioUnitario;
    } else if (precioUnitario) {
      updatedData.total = pedidoxproducto.cantidad * precioUnitario;
    }

    const actualizado = await pedidoxproducto.update(updatedData);
    res.status(200).json(actualizado);
  } catch (error) {
    console.error("Error al actualizar PedidoxProducto:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Eliminar PedidoxProducto ---
export const eliminarPedidoxProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await PedidoxProducto.destroy({ where: { id } });

    if (resultado > 0) {
      res.status(200).json({ message: 'PedidoxProducto eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'PedidoxProducto no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar PedidoxProducto:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};
