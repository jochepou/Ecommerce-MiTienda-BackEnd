// src/routes/Etiqueta.routes.js
import { Router } from 'express';
import Etiqueta from '../models/Etiqueta.js'; // Importamos el modelo 

const router = Router();

// --- GET /api/etiquetas (Obtener todas las etiquetas) ---
// Esta ruta recuperará todas las etiquetas de la base de datos.
router.get('/', async (req, res) => {
    try {
        // Etiqueta.findAll(): Método de Sequelize para obtener todos los registros
        // de la tabla asociada al modelo 'Etiqueta'.
        // Devuelve una promesa que resuelve con un array de instancias de Etiqueta.
        const etiquetas = await Etiqueta.findAll();
        res.status(200).json(etiquetas);
    } catch (error) {
        console.error("Error al obtener etiquetas:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
});

// --- GET /api/etiquetas/:id (Obtener un etiquetas por ID) ---
// Esta ruta recuperará una etiqueta específico basado en su ID.
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params; // Obtenemos el id de los parámetros de la URL

        // Etiqueta.findByPk(primaryKey): Método de Sequelize para buscar un registro
        // por su clave primaria (Primary Key). En este caso, 'id'.
        // Devuelve una promesa que resuelve con la instancia encontrada o null si no existe.
        const etiqueta = await Etiqueta.findByPk(id);

        if (etiqueta) {
            res.status(200).json(etiqueta);
        } else {
            res.status(404).json({ message: 'etiqueta no encontrada' });
        }
    } catch (error) {
        console.error("Error al obtener etiqueta por ID:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
});

// --- POST /api/etiquetas (Crear una nueva etiqueta) ---
// Esta ruta creará una nueva etiqueta en la base de datos.
router.post('/', async (req, res) => {
    try {
        // req.body contiene los datos enviados en el cuerpo de la solicitud HTTP (generalmente en formato JSON).
        // Etiqueta.create(data): Método de Sequelize para crear un nuevo registro.
        // 'data' es un objeto con los campos y valores de la nueva etiqueta.
        // Devuelve una promesa que resuelve con la instancia recién creada.
            const nuevaEtiqueta = await Etiqueta.create(req.body);
            res.status(201).json(nuevaEtiqueta); // 201 Created
    } catch (error) {
        console.error("Error al crear etiqueta:", error);
        // Manejo de errores específicos de Sequelize (ej. validaciones)
        if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
        }
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
});

// --- PUT /api/etiquetas/:id (Actualizar un etiqueta existente) ---
// Esta ruta actualizará la información de un etiqueta existente.
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const datosActualizar = req.body;

        // Primero, buscamos la etiqueta para asegurarnos de que existe.
        const etiqueta = await Etiqueta.findByPk(id);

        if (etiqueta) {
        // etiqueta.update(data): Método de instancia de Sequelize para actualizar
        // los campos del registro. 'data' es un objeto con los campos a modificar.
        // Devuelve una promesa que resuelve con la instancia actualizada.
        const etiquetaActualizada = await etiqueta.update(datosActualizar);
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
});

// --- DELETE /api/etiquetas/:id (Eliminar una etiqueta) ---
// Esta ruta eliminará un etiqueta de la base de datos.
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Etiqueta.destroy({ where: { condicion } }): Método de Sequelize para eliminar
        // registros que cumplan con la condición especificada en 'where'.
        // Devuelve una promesa que resuelve con el número de filas eliminadas.
        const resultado = await Etiqueta.destroy({
            where: { id: id }
        });

        if (resultado > 0) { // Si resultado es mayor que 0, significa que se eliminó al menos una fila.
            res.status(200).json({ message: 'Etiqueta eliminada exitosamente' }); // O 204 No Content si no se devuelve cuerpo
        } else {
            res.status(404).json({ message: 'Etiqueta no encontrada para eliminar' });
        }
    } catch (error) {
        console.error("Error al eliminar etiqueta:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
});

export default router;