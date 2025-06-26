import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Proveedor = sequelize.define('Proveedor', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    cuit: {
        type: DataTypes.STRING,
        allowNull: false,
    },

    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },

    domicilio: {
        type: DataTypes.STRING,
        allowNull: true
    },

    telefono: {
        type: DataTypes.STRING,
        allowNull: true
    },

    paginaWeb: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            isUrl: true
        }
    }

}, {
    tableName: 'proveedores',
    timestamps: false
});

export default Proveedor;