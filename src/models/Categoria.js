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

    activo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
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
    },

    idAdmin: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'admins',
            key: 'id'
        }
    }
    
}, {
    tableName: 'categorias',
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'

});

export default Categoria;
