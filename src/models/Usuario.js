// src/models/Usuario.js
import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import bcrypt from "bcrypt";

function isBcryptHash(s = "") {
  return typeof s === "string" && /^\$2[aby]\$/.test(s);
}

const Usuario = sequelize.define(
  "Usuario",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    // Datos personales
    nombre: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },

    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: "usuarios_email_uq",     // 🔒 índice único con nombre estable
      validate: { isEmail: true },
    },

    password: {
      type: DataTypes.STRING(255),     // bcrypt ~60 chars; 255 da margen
      allowNull: true,                 // null si se registró con OAuth
    },

    cuil: {
      type: DataTypes.STRING(20),
      allowNull: true,                 // ⚠️ no unique aquí (nullable en MySQL)
      // unique: 'usuarios_cuil_uq',   // si lo necesitás, lo vemos con cuidado
    },

    calle: { type: DataTypes.STRING(255), allowNull: true },
    ciudad: { type: DataTypes.STRING(120), allowNull: true },
    provincia: { type: DataTypes.STRING(120), allowNull: true },

    // Autenticación social
    proveedor: {
      type: DataTypes.STRING(30),      // 'local' | 'google' | 'facebook' | etc.
      allowNull: false,
      defaultValue: "local",
    },

    proveedorId: {
      type: DataTypes.STRING(191),     // 191 para compatibilidad con utf8mb4
      allowNull: true,
      // Unique compuesto abajo con 'indexes'
    },
  },
  {
    tableName: "usuarios",
    timestamps: true,

    indexes: [
      // 🔒 único estable para email (evita duplicar índices en cada alter)
      { name: "usuarios_email_uq", unique: true, fields: ["email"] },

      // 🔒 único para login social (solo aplica cuando proveedorId != null)
      // Nota: MySQL no soporta partial index "WHERE proveedorId IS NOT NULL",
      // así que asegurate de no repetir (proveedor, proveedorId) en la app.
      { name: "usuarios_proveedor_id_uq", unique: true, fields: ["proveedor", "proveedorId"] },

      // (Opcional) índices no únicos de búsqueda
      // { name: "usuarios_cuil_idx", fields: ["cuil"] },
    ],

    hooks: {
      // Antes de crear: hashea si viene en texto plano
      async beforeCreate(usuario) {
        if (usuario.password && !isBcryptHash(usuario.password)) {
          const salt = await bcrypt.genSalt(10);
          usuario.password = await bcrypt.hash(usuario.password, salt);
        }
      },
      // Antes de actualizar: hashea solo si cambió y no está ya en bcrypt
      async beforeUpdate(usuario) {
        if (usuario.changed("password")) {
          const newPass = usuario.password;
          if (newPass && !isBcryptHash(newPass)) {
            const salt = await bcrypt.genSalt(10);
            usuario.password = await bcrypt.hash(newPass, salt);
          }
        }
      },
    },
  }
);

// Método de instancia para validar contraseña
Usuario.prototype.validarPassword = async function (passwordPlano) {
  if (!this.password) return false;
  return bcrypt.compare(passwordPlano, this.password);
};

export default Usuario;
