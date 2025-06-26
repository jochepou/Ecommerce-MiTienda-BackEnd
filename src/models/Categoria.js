import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Categoria = sequelize.define('Categoria', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },

    descripcion: {
        type: DataTypes.STRING,
        allowNull: true
    },

    imagenUrl: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            isUrl: true // Valida que el valor sea una URL
        }
    }

}, {
    tableName: 'categorias',
    timestamps: false
});

export default Categoria;
