import { Pedido, Usuario, Carrito } from "../models/index.js";

// --- Obtener todos los pedidos ---
export const obtenerPedidos = async (req, res) => {
  try {
    const pedidos = await Pedido.findAll({
      include: [
        { model: Usuario, attributes: ['id', 'nombre', 'correo'] },
        { model: Carrito }
      ]
    });
    res.status(200).json(pedidos);
  } catch (error) {
    console.error("Error al obtener pedidos:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Obtener pedido por ID ---
export const obtenerPedidoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const pedido = await Pedido.findByPk(id, {
      include: [
        { model: Usuario, attributes: ['id', 'nombre', 'correo'] },
        { model: Carrito }
      ]
    });
    if (pedido) {
      res.status(200).json(pedido);
    } else {
      res.status(404).json({ message: 'Pedido no encontrado' });
    }
  } catch (error) {
    console.error(`Error al obtener Pedido con id ${req.params.id}:`, error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Crear un nuevo pedido ---
export const crearPedido = async (req, res) => {
  try {
    const { fecha, estadoPedido, montoFinal, idUsuario, idCarrito } = req.body;

    if (!idUsuario || !idCarrito) {
      return res.status(400).json({ message: "idUsuario e idCarrito son obligatorios" });
    }

    const nuevoPedido = await Pedido.create({
      fecha: fecha || new Date(),
      estadoPedido: estadoPedido || 'pendiente',
      montoFinal,
      idUsuario,
      idCarrito
    });

    res.status(201).json(nuevoPedido);
  } catch (error) {
    console.error("Error al crear pedido:", error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Actualizar pedido existente ---
export const actualizarPedido = async (req, res) => {
  try {
    const { id } = req.params;
    const pedido = await Pedido.findByPk(id);

    if (pedido) {
      const actualizado = await pedido.update(req.body);
      res.status(200).json(actualizado);
    } else {
      res.status(404).json({ message: 'Pedido no encontrado para actualizar' });
    }
  } catch (error) {
    console.error("Error al actualizar pedido:", error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};

// --- Eliminar pedido ---
export const eliminarPedido = async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await Pedido.destroy({ where: { id } });

    if (resultado > 0) {
      res.status(200).json({ message: 'Pedido eliminado exitosamente' });
    } else {
      res.status(404).json({ message: 'Pedido no encontrado para eliminar' });
    }
  } catch (error) {
    console.error("Error al eliminar pedido:", error);
    res.status(500).json({ message: 'Error interno del servidor', error: error.message });
  }
};
