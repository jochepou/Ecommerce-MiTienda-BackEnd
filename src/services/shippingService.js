// src/services/shippingService.js
import { getMany, getOne } from "../config/database.js";

/**
 * Obtiene información de envíos basada en la consulta del usuario.
 * @param {string} userMessage
 * @returns {Promise<{zones:any[], costs:Object, timeEstimates:Object, policies:Object, queryType:string, searchZone:string|null}>}
 */
export const getShippingInformation = async (userMessage) => {
  try {
    console.log("🚚 Consultando información de envíos");

    const queryAnalysis = analyzeShippingQuery(userMessage);

    const zones = await getShippingZones();

    const costs = queryAnalysis.needCosts
      ? await getShippingCosts(queryAnalysis.zone)
      : {};

    const timeEstimates = queryAnalysis.needTimeEstimates
      ? await getDeliveryTimes(queryAnalysis.zone)
      : {};

    const policies = await getShippingPolicies();

    return {
      zones,
      costs,
      timeEstimates,
      policies,
      queryType: queryAnalysis.type,
      searchZone: queryAnalysis.zone,
    };
  } catch (error) {
    console.error("Error obteniendo información de envíos:", error);
    return await getFallbackShippingInfo();
  }
};

/**
 * Analiza la consulta del usuario sobre envíos.
 */
export const analyzeShippingQuery = (message) => {
  const lowerMessage = String(message || "").toLowerCase();

  const analysis = {
    type: "general",
    needCosts: false,
    needTimeEstimates: false,
    zone: null,
  };

  // Tipo de consulta
  if (
    lowerMessage.includes("costo") ||
    lowerMessage.includes("precio") ||
    lowerMessage.includes("vale") ||
    lowerMessage.includes("cuanto") ||
    lowerMessage.includes("cuánto")
  ) {
    analysis.type = "cost";
    analysis.needCosts = true;
  } else if (
    lowerMessage.includes("tiempo") ||
    lowerMessage.includes("cuando") ||
    lowerMessage.includes("cuándo") ||
    lowerMessage.includes("demora") ||
    lowerMessage.includes("tardan")
  ) {
    analysis.type = "time";
    analysis.needTimeEstimates = true;
  } else if (
    lowerMessage.includes("zona") ||
    lowerMessage.includes("área") ||
    lowerMessage.includes("area") ||
    lowerMessage.includes("cobertura") ||
    lowerMessage.includes("entregan")
  ) {
    analysis.type = "zones";
  } else if (lowerMessage.includes("horario") || lowerMessage.includes("hora")) {
    analysis.type = "schedule";
  }

  // Zonas comunes (ejemplo CABA/AMBA; adaptá a tu DB si usás otros nombres)
  const zones = [
    "centro",
    "microcentro",
    "puerto madero",
    "san telmo",
    "la boca",
    "barracas",
    "constitución",
    "monserrat",
    "retiro",
    "recoleta",
    "palermo",
    "villa crespo",
    "almagro",
    "caballito",
    "flores",
    "once",
    "balvanera",
    "boedo",
    "parque chacabuco",
    "nueva pompeya",
  ];

  zones.forEach((zone) => {
    if (lowerMessage.includes(zone)) {
      analysis.zone = zone;
      analysis.needCosts = true;
      analysis.needTimeEstimates = true;
    }
  });

  return analysis;
};

/**
 * Zonas de entrega activas.
 */
export const getShippingZones = async () => {
  try {
    const query = `
      SELECT 
        id,
        nombre         AS name,
        descripcion    AS description,
        costo_base     AS cost,
        tiempo_estimado AS time,
        activo         AS active,
        orden          AS order_priority
      FROM zonas_entrega
      WHERE activo = 1
      ORDER BY orden, nombre
    `;
    return await getMany(query);
  } catch (error) {
    console.error("Error obteniendo zonas de entrega:", error);
    return [];
  }
};

/**
 * Costos por zona (opcional: filtrar por zona).
 */
export const getShippingCosts = async (specificZone = null) => {
  try {
    let query = `
      SELECT 
        z.nombre          AS zone_name,
        z.costo_base      AS base_cost,
        z.costo_express   AS express_cost,
        z.costo_programado AS scheduled_cost
      FROM zonas_entrega z
      WHERE z.activo = 1
    `;
    const params = [];

    if (specificZone) {
      query += ` AND LOWER(z.nombre) LIKE ?`;
      params.push(`%${specificZone.toLowerCase()}%`);
    }

    query += ` ORDER BY z.orden, z.nombre`;

    const results = await getMany(query, params);

    const costs = {};
    results.forEach((row) => {
      costs[row.zone_name] = {
        standard: row.base_cost,
        express: row.express_cost,
        scheduled: row.scheduled_cost,
      };
    });

    return costs;
  } catch (error) {
    console.error("Error obteniendo costos de envío:", error);
    return {};
  }
};

/**
 * Tiempos estimados por zona (opcional: filtrar por zona).
 */
export const getDeliveryTimes = async (specificZone = null) => {
  try {
    let query = `
      SELECT 
        z.nombre           AS zone_name,
        z.tiempo_estimado  AS standard_time,
        z.tiempo_express   AS express_time,
        z.horario_inicio   AS start_time,
        z.horario_fin      AS end_time
      FROM zonas_entrega z
      WHERE z.activo = 1
    `;
    const params = [];

    if (specificZone) {
      query += ` AND LOWER(z.nombre) LIKE ?`;
      params.push(`%${specificZone.toLowerCase()}%`);
    }

    query += ` ORDER BY z.orden, z.nombre`;

    const results = await getMany(query, params);

    const times = {};
    results.forEach((row) => {
      times[row.zone_name] = {
        standard: row.standard_time,
        express: row.express_time,
        schedule: {
          start: row.start_time,
          end: row.end_time,
        },
      };
    });

    return times;
  } catch (error) {
    console.error("Error obteniendo tiempos de entrega:", error);
    return {};
  }
};

/**
 * Políticas de envío (desde configuraciones o defaults).
 */
export const getShippingPolicies = async () => {
  try {
    const query = `
      SELECT 
        nombre      AS name,
        valor       AS value,
        descripcion AS description
      FROM configuraciones
      WHERE categoria = 'envios' AND activo = 1
      ORDER BY orden, nombre
    `;
    const results = await getMany(query);

    const policies = {};
    results.forEach((row) => {
      policies[row.name] = {
        value: row.value,
        description: row.description,
      };
    });

    if (Object.keys(policies).length === 0) {
      return getDefaultShippingPolicies();
    }

    return policies;
  } catch (error) {
    console.error("Error obteniendo políticas de envío:", error);
    return getDefaultShippingPolicies();
  }
};

/**
 * Políticas por defecto (si no hay configuradas en DB).
 */
export const getDefaultShippingPolicies = () => {
  return {
    horario_entrega: {
      value: "09:00 - 20:00",
      description: "Horario de entregas de lunes a domingo",
    },
    tiempo_preparacion: {
      value: "2-4 horas",
      description: "Tiempo mínimo para preparar el pedido",
    },
    pedido_minimo: {
      value: "$500",
      description: "Monto mínimo para entregas a domicilio",
    },
    envio_gratis: {
      value: "$1500",
      description: "Envío gratis en pedidos superiores a este monto",
    },
    areas_cobertura: {
      value: "CABA y Gran Buenos Aires",
      description: "Áreas donde realizamos entregas",
    },
  };
};

/**
 * Calcula costo de envío para una zona y tipo.
 * @param {string} zoneName
 * @param {number} orderValue
 * @param {"standard"|"express"|"scheduled"} deliveryType
 */
export const calculateShippingCost = async (
  zoneName,
  orderValue = 0,
  deliveryType = "standard"
) => {
  try {
    const query = `
      SELECT 
        costo_base            AS base_cost,
        costo_express         AS express_cost,
        costo_programado      AS scheduled_cost,
        envio_gratis_desde    AS free_shipping_threshold
      FROM zonas_entrega
      WHERE LOWER(nombre) LIKE ? AND activo = 1
      LIMIT 1
    `;

    const zone = await getOne(query, [`%${String(zoneName || "").toLowerCase()}%`]);

    if (!zone) {
      return { cost: null, error: "Zona no encontrada" };
    }

    let baseCost = 0;
    switch (deliveryType) {
      case "express":
        baseCost = zone.express_cost ?? zone.base_cost;
        break;
      case "scheduled":
        baseCost = zone.scheduled_cost ?? zone.base_cost;
        break;
      default:
        baseCost = zone.base_cost;
    }

    const freeShippingThreshold = zone.free_shipping_threshold ?? 1500;
    if (Number(orderValue) >= Number(freeShippingThreshold)) {
      baseCost = 0;
    }

    return {
      cost: baseCost,
      originalCost: deliveryType === "express" ? zone.express_cost : zone.base_cost,
      freeShipping: baseCost === 0 && Number(orderValue) >= Number(freeShippingThreshold),
      deliveryType,
    };
  } catch (error) {
    console.error("Error calculando costo de envío:", error);
    return { cost: null, error: error.message };
  }
};

/**
 * Verifica si una dirección está cubierta.
 */
export const checkCoverageArea = async (address) => {
  try {
    const normalizedAddress = String(address || "").toLowerCase().trim();

    const query = `
      SELECT 
        z.nombre          AS zone_name,
        z.costo_base      AS cost,
        z.tiempo_estimado AS time
      FROM zonas_entrega z
      WHERE z.activo = 1 AND (
        LOWER(z.nombre) LIKE ? OR
        LOWER(z.descripcion) LIKE ? OR
        FIND_IN_SET(?, LOWER(REPLACE(z.barrios_incluidos, ' ', ''))) > 0
      )
      ORDER BY z.orden
      LIMIT 1
    `;

    const params = [
      `%${normalizedAddress}%`,
      `%${normalizedAddress}%`,
      normalizedAddress,
    ];

    const result = await getOne(query, params);

    if (result) {
      return {
        covered: true,
        zone: result.zone_name,
        cost: result.cost,
        estimatedTime: result.time,
      };
    }
    return { covered: false, message: "Zona no cubierta por nuestro servicio de delivery" };
  } catch (error) {
    console.error("Error verificando cobertura:", error);
    return { covered: false, error: error.message };
  }
};

/**
 * Fallback cuando falla la DB.
 */
export const getFallbackShippingInfo = async () => {
  return {
    zones: [
      { name: "Centro", description: "Microcentro y zonas céntricas", cost: 300, time: "2-3 horas" },
      { name: "Zona Norte", description: "Recoleta, Palermo, Belgrano", cost: 400, time: "3-4 horas" },
      { name: "Zona Sur", description: "San Telmo, La Boca, Barracas", cost: 400, time: "3-4 horas" },
    ],
    costs: {
      Centro: { standard: 300, express: 450 },
      "Zona Norte": { standard: 400, express: 600 },
      "Zona Sur": { standard: 400, express: 600 },
    },
    timeEstimates: {
      Centro: { standard: "2-3 horas", express: "1-2 horas" },
      "Zona Norte": { standard: "3-4 horas", express: "2-3 horas" },
      "Zona Sur": { standard: "3-4 horas", express: "2-3 horas" },
    },
    policies: getDefaultShippingPolicies(),
    queryType: "fallback",
  };
};
