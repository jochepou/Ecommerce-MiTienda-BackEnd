import { DataTypes } from 'sequelize';
import sequelize from '../db/connection.js'; // Nota la extensión .js

const Producto = sequelize.define('Producto', {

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

    descripcion: {
        type: DataTypes.TEXT, // Usamos TEXT si puede ser una descripción larga
        allowNull: true
    },

    precioUnitario: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },

    stock: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    imagen: {
        type: DataTypes.STRING, // URL o nombre de archivo
        allowNull: true,
    },

    estado: {
        type: DataTypes.BOOLEAN, // true (activo), false (inactivo)
        allowNull: false,
        defaultValue: true
    },

    idEtiqueta: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'etiquetas', // nombre de la tabla
            key: 'id'
        }
    },

    idProveedor: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'proveedores', // Nombre de la TABLA referenciada
            key: 'id'
        }
    },

    idCategoria: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'categorias', // Nombre de la TABLA referenciada
            key: 'id'
        }
    },

    // NUEVOS CAMPOS AGREGADOS (Simulacro 2)
    oferta: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },

    idAdmin: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'admins',
            key: 'id'
        }
    },

    // NUEVOS CAMPOS AGREGADOS (Simulacro 2)
    descuento: {
        type: DataTypes.INTEGER,    //(representará un porcentaje, ej: 10 para 10%).
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: 0,
            max: 100
        }
    }

}, {
    tableName: 'productos',
    timestamps: false
});

export default Producto;
