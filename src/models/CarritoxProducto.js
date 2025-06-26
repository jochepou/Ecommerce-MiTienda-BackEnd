import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const CarritoxProducto = sequelize.define('CarritoxProducto', {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },

    idProducto: {
        type: DataTypes.INTEGER, // Coincidir con Producto
        allowNull: false,
        references: {
            model: 'productos', // Nombre de la TABLA
            key: 'id'
        }
    },

    idCarrito: {
        type: DataTypes.INTEGER, // Coincidir con el Carrito
        allowNull: false,
        references: {
            model: 'carritos', // Nombre de la TABLA
            key: 'id'
        }
    },

    cantidad: {
         type: DataTypes.INTEGER,
         allowNull: false,
         defaultValue: 1
    },

    precio: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },

    total: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    }

}, {
    tableName: 'carritoxProductos',
    timestamps: true // Habilita createdAt/updatedAt
});

export default CarritoxProducto;