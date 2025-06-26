import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Carrito = sequelize.define('Carrito', {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
        unique: true
    },

    fecha: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },

    descuento: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.00 // Recomendado si puede ser 0
    },

    montoFinal: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },

    idUsuario: {
        type: DataTypes.INTEGER, // Debe coincidir con idUsuario
        allowNull: false,
        references: {
            model: 'usuarios', // Nombre de la TABLA referenciada
            key: 'id'
        }
    },

    idCupon: {
        type: DataTypes.INTEGER, // Debe coincidir con idCupon
        allowNull: true,
        references: {
            model: 'cupones', // Nombre de la TABLA referenciada
            key: 'id'
        }
    }

}, {
    tableName: 'carritos',
    timestamps: false
});

export default Carrito;