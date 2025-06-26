import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Cupon = sequelize.define('Cupon', {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
        unique: true
    },

    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },

    codigo: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },

    descuento: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0, // Recomendado si puede ser 0
        validate: {
            min: 0,
            max: 100
        }
    },

    activo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }

}, {
    tableName: 'cupones',
    timestamps: false
});

export default Cupon;