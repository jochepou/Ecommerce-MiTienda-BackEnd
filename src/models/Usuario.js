import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Usuario = sequelize.define('Usuario', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    cuil: {
        type: DataTypes.STRING,
        allowNull: false,
    },

    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },

    calle: {
        type: DataTypes.STRING,
        allowNull: true
    },

    ciudad: {
        type: DataTypes.STRING,
        allowNull: true
    },

    provincia: {
        type: DataTypes.STRING,
        allowNull: true
    },

    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },

    contraseña: {
        type: DataTypes.STRING,
        allowNull: false
    },

    rol: {
        type: DataTypes.ENUM('administrador', 'cliente'),
        allowNull: false,
        defaultValue: 'cliente'
    }

}, {
    tableName: 'usuarios',
    timestamps: false
});

export default Usuario;
