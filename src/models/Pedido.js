import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Pedido = sequelize.define('Pedido', {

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

    estadoPedido: {
        type: DataTypes.ENUM('pendiente', 'pagado', 'enviado', 'entregado'),
        allowNull: false,
        defaultValue: 'pendiente'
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
    
    idCarrito: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'carritos',
            key: 'id'
        }
    }

}, {
    tableName: 'pedidos',
    timestamps: false
});

export default Pedido;