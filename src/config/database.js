// src/config/database.js
import { Sequelize } from "sequelize";
import dotenv from "dotenv";
dotenv.config();

const {
  DB_HOST = "localhost",
  DB_PORT = "3306",
  DB_NAME = "mi_proyecto_db",
  DB_USERNAME,
  DB_USER,
  DB_PASSWORD = "",
  NODE_ENV = "development",
} = process.env;

const USER = DB_USERNAME || DB_USER || "root";

const sequelize = new Sequelize(DB_NAME, USER, DB_PASSWORD, {
  host: DB_HOST,
  port: Number(DB_PORT),
  dialect: "mysql",
  logging: NODE_ENV === "development" ? false : false, // poné true para ver SQL
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  dialectOptions: {
    charset: "utf8mb4",
  },
  define: {
    // evita createdAt/updatedAt si tus tablas no los tienen
    // timestamps: false,
  },
});

export const testConnection = async () => {
  try {
    await sequelize.authenticate();
    return true;
  } catch (e) {
    console.error("DB connection error (Sequelize):", e?.message || e);
    return false;
  }
};

export default sequelize;
export { Sequelize };
