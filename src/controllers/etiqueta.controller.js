import Etiqueta from "../models/Etiqueta.js";

// --- GET /api/etiquetas ---
export const obtenerEtiquetas = async (req, res) => {
    try {
        const etiquetas = await Etiqueta.findAll();
        res.status(200).json(etiquetas);
    } catch (error) {
        console.error("Error al obtener etiquetas:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- GET /api/etiquetas/:id ---
export const obtenerEtiquetaPorId = async (req, res) => {
    try {
        const { id } = req.params;
        const etiqueta = await Etiqueta.findByPk(id);

        if (etiqueta) {
            res.status(200).json(etiqueta);
        } else {
            res.status(404).json({ message: 'Etiqueta no encontrada' });
        }
    } catch (error) {
        console.error("Error al obtener etiqueta por ID:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- POST /api/etiquetas ---
export const crearEtiqueta = async (req, res) => {
    try {
        const nuevaEtiqueta = await Etiqueta.create(req.body);
        res.status(201).json(nuevaEtiqueta);
    } catch (error) {
        console.error("Error al crear etiqueta:", error);
        if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
        }
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- PUT /api/etiquetas/:id ---
export const actualizarEtiqueta = async (req, res) => {
    try {
        const { id } = req.params;
        const etiqueta = await Etiqueta.findByPk(id);

        if (etiqueta) {
            const etiquetaActualizada = await etiqueta.update(req.body);
            res.status(200).json(etiquetaActualizada);
        } else {
            res.status(404).json({ message: 'Etiqueta no encontrada para actualizar' });
        }
    } catch (error) {
        console.error("Error al actualizar etiqueta:", error);
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
        }
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- DELETE /api/etiquetas/:id ---
export const eliminarEtiqueta = async (req, res) => {
    try {
        const { id } = req.params;
        const resultado = await Etiqueta.destroy({ where: { id } });

        if (resultado > 0) {
            res.status(200).json({ message: 'Etiqueta eliminada exitosamente' });
        } else {
            res.status(404).json({ message: 'Etiqueta no encontrada para eliminar' });
        }
    } catch (error) {
        console.error("Error al eliminar etiqueta:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};
