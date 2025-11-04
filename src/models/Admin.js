// src/models/Admin.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js'; // ⬅️ usa la MISMA instancia que index.js

const Admin = sequelize.define('Admin', {
  // Tu código usa idAdmin, la DB usa "id"
  idAdmin: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    field: 'id',
  },
  nombre: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  // Contraseña en TEXTO PLANO por ahora (mapea a column "password")
  password: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'password',
  },
  puesto: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  fechaInicio: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  activo: {
    type: DataTypes.BOOLEAN, // en MySQL será TINYINT(1)
    allowNull: false,
    defaultValue: true,
  },
}, {
  tableName: 'admins',
  timestamps: false,
});

export default Admin;
