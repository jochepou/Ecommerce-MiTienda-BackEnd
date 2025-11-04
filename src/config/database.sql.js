// src/config/database.sql.js
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { getMany, getOne, executeQuery, testConnection } from "../config/database.sql.js";

dotenv.config();

// === Configuración de conexión ===
const DB_USER = process.env.DB_USERNAME || process.env.DB_USER || "root";

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: DB_USER,
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "mi_proyecto_db",
  waitForConnections: true,
  connectionLimit: 5, // mismo número que tu pool max en Sequelize
  queueLimit: 0,
  charset: "utf8mb4",
};

// === Crear pool de conexiones ===
export const pool = mysql.createPool(dbConfig);

// === Función para probar conexión ===
export const testConnection = async () => {
  try {
    const conn = await pool.getConnection();
    console.log("✅ Conexión a base de datos exitosa");
    console.log(`📊 Base de datos: ${dbConfig.database}`);
    console.log(`🖥️  Host: ${dbConfig.host}:${dbConfig.port}`);
    conn.release();
  } catch (error) {
    console.error("❌ Error conectando a la base de datos:", error.message);
  }
};

// === Helpers genéricos ===
export const executeQuery = async (query, params = []) => {
  try {
    const [rows] = await pool.execute(query, params);
    return rows;
  } catch (error) {
    console.error("Error ejecutando query:", error.message);
    console.error("Query:", query);
    console.error("Parámetros:", params);
    throw new Error(`Error en base de datos: ${error.message}`);
  }
};

export const getOne = async (query, params = []) => {
  const rows = await executeQuery(query, params);
  return rows.length ? rows[0] : null;
};

export const getMany = async (query, params = []) => {
  return await executeQuery(query, params);
};

export const insert = async (query, params = []) => {
  const [result] = await pool.execute(query, params);
  return { insertId: result.insertId, affectedRows: result.affectedRows };
};

export const update = async (query, params = []) => {
  const [result] = await pool.execute(query, params);
  return { affectedRows: result.affectedRows, changedRows: result.changedRows ?? result.affectedRows };
};

// === Cierre del pool ===
export const closeConnection = async () => {
  try {
    await pool.end();
    console.log("🔒 Pool de conexiones cerrado");
  } catch (error) {
    console.error("Error cerrando conexiones:", error.message);
  }
};
