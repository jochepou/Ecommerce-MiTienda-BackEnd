// src/services/productService.js
import { getMany, getOne } from "../config/database.js";

/**
 * Obtiene todos los productos activos para que la IA pueda usarlos como contexto.
 * @returns {Promise<{products: any[], queryType: string, suggestions: string[]}>}
 */
export const getProductInformation = async () => {
  try {
    console.log("🎂 Consultando todos los productos para la IA");

    const query = `
      SELECT 
        id,
        nombre         AS name,
        descripcion    AS description,
        precio         AS price,
        id_categoria   AS category_id,
        sabor          AS flavor,
        disponible     AS available,
        ingredientes   AS ingredients,
        imagen         AS image
      FROM productos
      WHERE activo = 1
      ORDER BY nombre
    `;

    const products = await getMany(query);

    return {
      products,
      queryType: "all-products-for-ia",
      suggestions: ["La información de todos los productos ha sido cargada."],
    };
  } catch (error) {
    console.error("Error obteniendo productos para la IA:", error);
    return {
      products: [],
      queryType: "fallback",
      suggestions: ["Hubo un error al cargar la información de los productos."],
    };
  }
};

/**
 * Obtiene un producto por ID (opcional para usos puntuales).
 * @param {number|string} productId
 * @returns {Promise<object|null>}
 */
export const getProductById = async (productId) => {
  try {
    const query = `
      SELECT 
        p.id,
        p.nombre        AS name,
        p.descripcion   AS description,
        p.precio        AS price,
        p.sabor         AS flavor,
        p.disponible    AS available,
        p.ingredientes  AS ingredients,
        p.imagen        AS image,
        c.nombre        AS category_name
      FROM productos p
      LEFT JOIN categorias c ON p.id_categoria = c.id
      WHERE p.id = ? AND p.activo = 1
    `;
    return await getOne(query, [productId]);
  } catch (error) {
    console.error("Error obteniendo producto por ID:", error);
    return null;
  }
};
