import Categoria from "../models/Categoria.js";

// --- GET /api/categorias (Obtener todas las categorias) ---
export const obtenerCategorias = async (req, res) => {
    try {
        const categorias = await Categoria.findAll();
        res.status(200).json(categorias);
    } catch (error) {
        console.error("Error al obtener categorias:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- GET /api/categorias/:id (Obtener una categoria por ID) ---
export const obtenerCategoriaPorId = async (req, res) => {
    try {
        const { id } = req.params;
        const categoria = await Categoria.findByPk(id);

        if (categoria) {
            res.status(200).json(categoria);
        } else {
            res.status(404).json({ message: 'Categoria no encontrada' });
        }
    } catch (error) {
        console.error("Error al obtener categoria por ID:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- POST /api/categorias (Crear una nueva categoria) ---
export const crearCategoria = async (req, res) => {
    try {
        const nuevaCategoria = await Categoria.create(req.body);
        res.status(201).json(nuevaCategoria);
    } catch (error) {
        console.error("Error al crear categoria:", error);
        if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
        }
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- PUT /api/categorias/:id (Actualizar una categoria existente) ---
export const actualizarCategoria = async (req, res) => {
    try {
        const { id } = req.params;
        const categoria = await Categoria.findByPk(id);

        if (categoria) {
            const categoriaActualizada = await categoria.update(req.body);
            res.status(200).json(categoriaActualizada);
        } else {
            res.status(404).json({ message: 'Categoria no encontrada para actualizar' });
        }
    } catch (error) {
        console.error("Error al actualizar categoria:", error);
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
        }
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};

// --- DELETE /api/categorias/:id (Eliminar una categoria) ---
export const eliminarCategoria = async (req, res) => {
    try {
        const { id } = req.params;
        const resultado = await Categoria.destroy({ where: { id } });

        if (resultado > 0) {
            res.status(200).json({ message: 'Categoria eliminada exitosamente' });
        } else {
            res.status(404).json({ message: 'Categoria no encontrada para eliminar' });
        }
    } catch (error) {
        console.error("Error al eliminar categoria:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
};
