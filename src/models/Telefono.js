import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Telefono = sequelize.define('Telefono', {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
        unique: true
    },

    numero: {
        type: DataTypes.STRING,
        allowNull: false
    },

    descripcion: {
        type: DataTypes.STRING,
        allowNull: true
    },

    idUsuario: {
        type: DataTypes.INTEGER, // Debe coincidir con Usuario
        allowNull: false,
        references: {
            model: 'usuarios', // Nombre de la TABLA referenciada
            key: 'id'
        }
    }

}, {
    tableName: 'telefonos',
    timestamps: false
});

export default Telefono;