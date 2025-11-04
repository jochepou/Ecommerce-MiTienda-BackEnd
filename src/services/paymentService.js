// src/services/paymentService.js
import { getMany, getOne } from "../config/database.js";

/**
 * Obtiene información de medios de pago basada en la consulta del usuario
 * @param {string} userMessage
 * @returns {Promise<Object>}
 */
export const getPaymentInformation = async (userMessage) => {
  try {
    console.log("💳 Consultando información de medios de pago");

    const queryAnalysis = analyzePaymentQuery(userMessage);

    const methods = await getPaymentMethods(queryAnalysis.specificMethod);
    const policies = await getPaymentPolicies();

    let requirements = [];
    if (queryAnalysis.needRequirements) {
      requirements = await getPaymentRequirements(queryAnalysis.type);
    }

    return {
      methods,
      policies,
      requirements,
      queryType: queryAnalysis.type,
      searchMethod: queryAnalysis.specificMethod,
    };
  } catch (error) {
    console.error("Error obteniendo información de medios de pago:", error);
    return await getFallbackPaymentInfo();
  }
};

/**
 * Analiza la consulta del usuario sobre medios de pago
 */
export const analyzePaymentQuery = (message = "") => {
  const lowerMessage = String(message).toLowerCase();

  const analysis = {
    type: "general",
    specificMethod: null,
    needRequirements: false,
  };

  if (
    lowerMessage.includes("tarjeta") ||
    lowerMessage.includes("credito") ||
    lowerMessage.includes("crédito") ||
    lowerMessage.includes("debito") ||
    lowerMessage.includes("débito") ||
    lowerMessage.includes("visa") ||
    lowerMessage.includes("mastercard")
  ) {
    analysis.type = "card";
    analysis.specificMethod = "tarjeta";
    analysis.needRequirements = true;
  } else if (lowerMessage.includes("efectivo") || lowerMessage.includes("cash")) {
    analysis.type = "cash";
    analysis.specificMethod = "efectivo";
  } else if (
    lowerMessage.includes("transferencia") ||
    lowerMessage.includes("banco")
  ) {
    analysis.type = "transfer";
    analysis.specificMethod = "transferencia";
    analysis.needRequirements = true;
  } else if (
    lowerMessage.includes("mercado pago") ||
    lowerMessage.includes("mercadopago") ||
    lowerMessage.includes("mp")
  ) {
    analysis.type = "digital";
    analysis.specificMethod = "mercado_pago";
  } else if (lowerMessage.includes("paypal")) {
    analysis.type = "digital";
    analysis.specificMethod = "paypal";
  } else if (
    lowerMessage.includes("cuota") ||
    lowerMessage.includes("cuotas") ||
    lowerMessage.includes("financiacion") ||
    lowerMessage.includes("financiación") ||
    lowerMessage.includes("planes")
  ) {
    analysis.type = "financing";
    analysis.needRequirements = true;
  } else if (
    lowerMessage.includes("factura") ||
    lowerMessage.includes("recibo") ||
    lowerMessage.includes("comprobante")
  ) {
    analysis.type = "invoice";
    analysis.needRequirements = true;
  } else if (
    lowerMessage.includes("descuento") ||
    lowerMessage.includes("promocion") ||
    lowerMessage.includes("promoción") ||
    lowerMessage.includes("oferta")
  ) {
    analysis.type = "discounts";
  }

  return analysis;
};

/**
 * Obtiene los métodos de pago desde la base de datos
 */
export const getPaymentMethods = async (specificMethod = null) => {
  try {
    let query = `
      SELECT 
        id,
        nombre       AS name,
        descripcion  AS description,
        tipo         AS type,
        activo       AS active,
        comision     AS fee,
        icono        AS icon,
        orden        AS order_priority,
        requiere_datos AS requires_data
      FROM medios_pago
      WHERE activo = 1
    `;

    const params = [];

    if (specificMethod) {
      query += ` AND (LOWER(nombre) LIKE ? OR LOWER(tipo) LIKE ?)`;
      params.push(`%${specificMethod}%`, `%${specificMethod}%`);
    }

    query += ` ORDER BY orden, nombre`;

    return await getMany(query, params);
  } catch (error) {
    console.error("Error obteniendo métodos de pago:", error);
    return [];
  }
};

/**
 * Obtiene políticas de pago
 */
export const getPaymentPolicies = async () => {
  try {
    const query = `
      SELECT 
        nombre      AS name,
        valor       AS value,
        descripcion AS description
      FROM configuraciones
      WHERE categoria = 'pagos' AND activo = 1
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
      return getDefaultPaymentPolicies();
    }

    return policies;
  } catch (error) {
    console.error("Error obteniendo políticas de pago:", error);
    return getDefaultPaymentPolicies();
  }
};

/**
 * Obtiene requisitos específicos según tipo de pago
 */
export const getPaymentRequirements = async (paymentType) => {
  try {
    const query = `
      SELECT 
        requisito   AS requirement,
        descripcion AS description
      FROM requisitos_pago
      WHERE tipo = ? AND activo = 1
      ORDER BY orden
    `;

    const results = await getMany(query, [paymentType]);

    if (!results || results.length === 0) {
      return getDefaultRequirements(paymentType);
    }

    return results.map((row) => ({
      requirement: row.requirement,
      description: row.description,
    }));
  } catch (error) {
    console.error("Error obteniendo requisitos de pago:", error);
    return getDefaultRequirements(paymentType);
  }
};

/**
 * Políticas de pago por defecto
 */
export const getDefaultPaymentPolicies = () => {
  return {
    anticipo_requerido: {
      value: "50%",
      description: "Anticipo requerido para pedidos superiores a $1000",
    },
    tiempo_reserva: {
      value: "24 horas",
      description:
        "Tiempo máximo para confirmar pago y mantener la reserva del pedido",
    },
    reembolsos: {
      value: "48 horas antes",
      description: "Reembolsos hasta 48 horas antes de la entrega",
    },
    facturacion: {
      value: "A y B disponible",
      description: "Emitimos facturas A y B",
    },
    comisiones: {
      value: "Incluidas en precio",
      description: "Las comisiones están incluidas en el precio final",
    },
  };
};

/**
 * Requisitos por defecto según tipo de pago
 */
export const getDefaultRequirements = (paymentType) => {
  const requirements = {
    card: [
      { requirement: "Tarjeta válida", description: "Crédito o débito vigente" },
      { requirement: "DNI del titular", description: "Documento del titular" },
      { requirement: "Código de seguridad", description: "CVV de la tarjeta" },
    ],
    transfer: [
      { requirement: "Datos bancarios", description: "CBU y datos de cuenta" },
      { requirement: "Comprobante", description: "Enviar comprobante" },
      {
        requirement: "Referencia",
        description: "Indicar número de pedido en la transferencia",
      },
    ],
    financing: [
      {
        requirement: "Monto mínimo",
        description: "Pedidos superiores a $2000 para financiación",
      },
      {
        requirement: "Aprobación crediticia",
        description: "Sujeto a aprobación de la entidad financiera",
      },
      { requirement: "Anticipo 30%", description: "Se requiere anticipo del 30%" },
    ],
    invoice: [
      { requirement: "CUIT/CUIL", description: "Número para facturación" },
      { requirement: "Razón social", description: "Nombre o razón social completa" },
      { requirement: "Domicilio fiscal", description: "Dirección fiscal registrada" },
    ],
  };

  return requirements[paymentType] || [];
};

/**
 * Calcula comisiones por método de pago
 */
export const calculatePaymentFee = async (paymentMethodId, amount) => {
  try {
    const query = `
      SELECT 
        nombre          AS name,
        comision        AS fee_percentage,
        comision_fija   AS fixed_fee,
        maximo_comision AS max_fee
      FROM medios_pago
      WHERE id = ? AND activo = 1
      LIMIT 1
    `;

    const method = await getOne(query, [paymentMethodId]);

    if (!method) {
      return {
        fee: 0,
        error: "Método de pago no encontrado",
      };
    }

    let calculatedFee = 0;

    if (Number(method.fee_percentage) > 0) {
      calculatedFee = (Number(amount) * Number(method.fee_percentage)) / 100;
    }

    if (Number(method.fixed_fee) > 0) {
      calculatedFee += Number(method.fixed_fee);
    }

    if (Number(method.max_fee) > 0 && calculatedFee > Number(method.max_fee)) {
      calculatedFee = Number(method.max_fee);
    }

    return {
      fee: calculatedFee,
      feePercentage: Number(method.fee_percentage) || 0,
      fixedFee: Number(method.fixed_fee) || 0,
      maxFee: Number(method.max_fee) || 0,
      total: Number(amount) + calculatedFee,
      methodName: method.name,
    };
  } catch (error) {
    console.error("Error calculando comisión:", error);
    return {
      fee: 0,
      error: error.message,
    };
  }
};

/**
 * Verifica disponibilidad de financiación
 */
export const checkFinancingAvailability = async (amount, _customerData = {}) => {
  try {
    const policies = await getPaymentPolicies();
    const minRaw = policies?.financiacion_minima?.value ?? "2000";
    // admite "2000" o "2000,00" o "$2000"
    const parsed = parseInt(String(minRaw).replace(/[^\d]/g, ""), 10);
    const minAmount = Number.isFinite(parsed) ? parsed : 2000;

    if (Number(amount) < minAmount) {
      return {
        available: false,
        reason: `Monto mínimo para financiación: $${minAmount}`,
        minAmount,
      };
    }

    const query = `
      SELECT 
        cuotas     AS installments,
        interes    AS interest_rate,
        descripcion AS description,
        activo     AS active
      FROM planes_financiacion
      WHERE activo = 1 AND monto_minimo <= ?
      ORDER BY cuotas
    `;
    const plans = await getMany(query, [amount]);

    return {
      available: true,
      plans,
      requiredAdvance: Number(amount) * 0.3, // 30% de anticipo
      amount: Number(amount),
    };
  } catch (error) {
    console.error("Error verificando financiación:", error);
    return {
      available: false,
      error: error.message,
    };
  }
};

/**
 * Información de respaldo en caso de error de BD
 */
export const getFallbackPaymentInfo = async () => {
  return {
    methods: [
      {
        name: "Efectivo",
        description: "Pago en efectivo contra entrega",
        type: "cash",
        fee: 0,
      },
      {
        name: "Tarjeta de Crédito/Débito",
        description: "Visa, Mastercard, American Express",
        type: "card",
        fee: 3.5,
      },
      {
        name: "Transferencia Bancaria",
        description: "CBU y datos bancarios disponibles",
        type: "transfer",
        fee: 0,
      },
      {
        name: "Mercado Pago",
        description: "Pago digital con Mercado Pago",
        type: "digital",
        fee: 2.9,
      },
    ],
    policies: getDefaultPaymentPolicies(),
    requirements: [
      "Los precios incluyen IVA",
      "Emitimos facturas A y B",
      "Descuentos por pago en efectivo",
    ],
    queryType: "fallback",
  };
};
