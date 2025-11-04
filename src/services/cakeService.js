// src/services/cakeService.js
import { getMany } from "../config/database.js";
import { generateText } from "../config/gemini.js";

/**
 * Crea un diseño de torta personalizada basado en la solicitud del usuario (solo TEXTO).
 * @param {string} userMessage
 * @returns {Promise<Object>}
 */
export const createCakeDesign = async (userMessage) => {
  try {
    console.log("🎨 Creando diseño de torta personalizada (texto)");

    // 1) Analizar el pedido del usuario (regex/keywords)
    const designAnalysis = analyzeCakeRequest(userMessage);

    // 2) Generar descripción con IA (Gemini) — solo texto
    const system = `Eres un asistente pastelero experto. 
Redacta una descripción amable y concreta de una torta personalizada a partir del pedido del cliente.
Incluye: temática/ocasión, combinación de colores, sabores y capas, tipo de cobertura (buttercream/fondant), 
decoraciones sugeridas y una idea de presentación. Sé específico pero conciso (8–12 líneas).`;

    const aiDescriptionRes = await generateText([
      { role: "system", content: system },
      {
        role: "user",
        content: `Pedido del cliente: ${userMessage}.
Datos detectados (heurística): ${JSON.stringify(designAnalysis, null, 2)}`,
      },
    ]);

    const aiDescription =
      (aiDescriptionRes?.success && aiDescriptionRes.text) ||
      "Torta personalizada con diseño a medida, combinando sabores y decoración según tu pedido.";

    // 3) Especificaciones técnicas (tiempos, porciones, basePrice, etc.)
    const specifications = await getCakeSpecifications(designAnalysis);

    // 4) Precio estimado
    const estimatedPrice = await calculateEstimatedPrice(
      designAnalysis,
      specifications
    );

    // 5) Sugerencias adicionales
    const suggestions = await generateDesignSuggestions(designAnalysis);

    return {
      description: aiDescription,
      design: {
        theme: designAnalysis.theme,
        occasion: designAnalysis.occasion,
        colors: designAnalysis.colors,
        size: designAnalysis.size,
        decorations: designAnalysis.decorations,
        flavors: designAnalysis.flavors,
      },
      specifications,
      imageUrl: null, // 🔕 sin generación de imagen
      estimatedPrice,
      suggestions,
      processingInfo: {
        preparationTime: specifications.preparationTime,
        advanceNotice: specifications.advanceNotice,
        availability: true,
      },
    };
  } catch (error) {
    console.error("Error creando diseño de torta:", error);
    return await getFallbackCakeDesign(userMessage);
  }
};

/**
 * Analiza la solicitud del usuario para extraer elementos de diseño.
 */
export const analyzeCakeRequest = (message) => {
  const lowerMessage = String(message || "").toLowerCase();

  const analysis = {
    occasion: null,
    theme: null,
    colors: [],
    size: null,
    decorations: [],
    flavors: [],
    ageGroup: null,
    gender: null,
    style: null,
  };

  // Ocasión
  const occasions = {
    cumpleaños: "cumpleanos",
    boda: "boda",
    matrimonio: "boda",
    aniversario: "aniversario",
    graduación: "graduacion",
    graduacion: "graduacion",
    bautizo: "bautizo",
    comunión: "comunion",
    comunion: "comunion",
    quinceaños: "quince",
    "sweet 16": "sweet_16",
    "baby shower": "baby_shower",
    "gender reveal": "gender_reveal",
    despedida: "despedida",
  };
  Object.entries(occasions).forEach(([key, value]) => {
    if (lowerMessage.includes(key)) analysis.occasion = value;
  });

  // Temas
  const themes = [
    "princesa",
    "superhéroe",
    "superheroe",
    "unicornio",
    "dinosaurio",
    "futbol",
    "deportes",
    "música",
    "musica",
    "arte",
    "flores",
    "mariposas",
    "corazones",
    "estrellas",
    "arco iris",
    "frozen",
    "disney",
    "marvel",
    "pokemon",
    "minecraft",
    "fortnite",
    "unicornios",
    "sirena",
    "pirata",
    "carreras",
    "construcción",
    "construccion",
    "jardín",
    "jardin",
    "vintage",
    "moderno",
    "elegante",
    "rustico",
    "tropical",
    "navidad",
    "halloween",
  ];
  themes.forEach((t) => {
    if (lowerMessage.includes(t)) analysis.theme = t;
  });

  // Colores
  const colors = [
    "rosa",
    "azul",
    "verde",
    "amarillo",
    "rojo",
    "morado",
    "violeta",
    "naranja",
    "blanco",
    "negro",
    "dorado",
    "plateado",
    "celeste",
    "fucsia",
    "turquesa",
    "coral",
    "lavanda",
    "mint",
    "beige",
  ];
  colors.forEach((c) => {
    if (lowerMessage.includes(c)) analysis.colors.push(c);
  });

  // Tamaño
  if (
    lowerMessage.includes("chica") ||
    lowerMessage.includes("pequeña") ||
    lowerMessage.includes("pequena") ||
    lowerMessage.includes("6 personas") ||
    lowerMessage.includes("personal")
  ) {
    analysis.size = "small";
  } else if (
    lowerMessage.includes("mediana") ||
    lowerMessage.includes("12 personas") ||
    lowerMessage.includes("familia")
  ) {
    analysis.size = "medium";
  } else if (
    lowerMessage.includes("grande") ||
    lowerMessage.includes("20 personas") ||
    lowerMessage.includes("fiesta")
  ) {
    analysis.size = "large";
  } else if (
    lowerMessage.includes("extra grande") ||
    lowerMessage.includes("30 personas") ||
    lowerMessage.includes("evento")
  ) {
    analysis.size = "extra_large";
  }

  // Decoraciones
  const decorations = [
    "figuras",
    "muñecos",
    "munecos",
    "flores naturales",
    "flores de azúcar",
    "flores de azucar",
    "mariposas",
    "perlas",
    "brillos",
    "glitter",
    "fondant",
    "buttercream",
    "merengue",
    "chocolate",
    "frutas",
    "velas",
    "topper",
    "banderines",
    "globos",
    "encaje",
    "lazos",
  ];
  decorations.forEach((d) => {
    if (lowerMessage.includes(d)) analysis.decorations.push(d);
  });

  // Sabores
  const flavors = [
    "chocolate",
    "vainilla",
    "fresa",
    "frutilla",
    "red velvet",
    "zanahoria",
    "limón",
    "limon",
    "café",
    "cafe",
    "dulce de leche",
    "tres leches",
    "coco",
    "banana",
    "manzana",
    "naranja",
    "maracuyá",
    "maracuya",
    "cheesecake",
  ];
  flavors.forEach((f) => {
    if (lowerMessage.includes(f)) analysis.flavors.push(f);
  });

  // Grupo etario
  if (
    lowerMessage.includes("niña") ||
    lowerMessage.includes("nina") ||
    lowerMessage.includes("niño") ||
    lowerMessage.includes("nino") ||
    lowerMessage.includes("infantil") ||
    lowerMessage.includes("bebé") ||
    lowerMessage.includes("bebe")
  ) {
    analysis.ageGroup = "child";
  } else if (
    lowerMessage.includes("adolescente") ||
    lowerMessage.includes("teen")
  ) {
    analysis.ageGroup = "teen";
  } else if (
    lowerMessage.includes("adulto") ||
    lowerMessage.includes("adulta")
  ) {
    analysis.ageGroup = "adult";
  }

  // Género
  if (
    lowerMessage.includes("niña") ||
    lowerMessage.includes("nina") ||
    lowerMessage.includes("mujer") ||
    lowerMessage.includes("femenino")
  ) {
    analysis.gender = "female";
  } else if (
    lowerMessage.includes("niño") ||
    lowerMessage.includes("nino") ||
    lowerMessage.includes("hombre") ||
    lowerMessage.includes("masculino")
  ) {
    analysis.gender = "male";
  }

  // Estilo
  if (
    lowerMessage.includes("elegante") ||
    lowerMessage.includes("sofisticado")
  ) {
    analysis.style = "elegant";
  } else if (
    lowerMessage.includes("divertido") ||
    lowerMessage.includes("colorido")
  ) {
    analysis.style = "fun";
  } else if (
    lowerMessage.includes("sencillo") ||
    lowerMessage.includes("minimalista")
  ) {
    analysis.style = "simple";
  } else if (
    lowerMessage.includes("rustico") ||
    lowerMessage.includes("campestre")
  ) {
    analysis.style = "rustic";
  }

  return analysis;
};

/**
 * Obtiene especificaciones técnicas para la torta.
 */
export const getCakeSpecifications = async (designAnalysis) => {
  try {
    // heurística rápida
    let preparationTime = "24-48 horas";
    let advanceNotice = "48 horas";

    if (
      (designAnalysis.decorations?.length || 0) > 3 ||
      designAnalysis.occasion === "boda" ||
      designAnalysis.size === "extra_large"
    ) {
      preparationTime = "48-72 horas";
      advanceNotice = "72 horas";
    }

    const portions = {
      small: "6-8 personas",
      medium: "12-15 personas",
      large: "20-25 personas",
      extra_large: "30-40 personas",
    };

    // Buscar especificaciones en BD si existen
    const query = `
      SELECT 
        tamaño              AS size,
        porciones           AS portions,
        tiempo_preparacion  AS prep_time,
        precio_base         AS base_price
      FROM especificaciones_torta
      WHERE activo = 1
      ORDER BY orden
    `;
    const dbSpecs = await getMany(query);

    return {
      preparationTime,
      advanceNotice,
      portions: portions[designAnalysis.size] || "A consultar",
      basePrice: getBasePrice(designAnalysis.size),
      complexity: calculateComplexity(designAnalysis),
      ingredients: await getSuggestedIngredients(designAnalysis),
      dbSpecs: dbSpecs || [],
    };
  } catch (error) {
    console.error("Error obteniendo especificaciones:", error);
    return getDefaultSpecifications(designAnalysis);
  }
};

/**
 * Calcula precio estimado.
 */
export const calculateEstimatedPrice = async (designAnalysis, specifications) => {
  try {
    let basePrice = specifications.basePrice || 1000;
    let totalPrice = basePrice;

    const factors = {
      occasion: {
        boda: 2.0,
        quince: 1.8,
        graduacion: 1.5,
        cumpleanos: 1.2,
        bautizo: 1.3,
      },
      complexity: {
        low: 1.0,
        medium: 1.4,
        high: 2.0,
        very_high: 2.5,
      },
      size: {
        small: 1.0,
        medium: 1.5,
        large: 2.2,
        extra_large: 3.0,
      },
    };

    if (designAnalysis.occasion && factors.occasion[designAnalysis.occasion]) {
      totalPrice *= factors.occasion[designAnalysis.occasion];
    }
    if (specifications.complexity && factors.complexity[specifications.complexity]) {
      totalPrice *= factors.complexity[specifications.complexity];
    }
    if (designAnalysis.size && factors.size[designAnalysis.size]) {
      totalPrice *= factors.size[designAnalysis.size];
    }

    const decorationCosts = {
      figuras: 300,
      "flores naturales": 200,
      "flores de azúcar": 400,
      "flores de azucar": 400,
      fondant: 250,
      chocolate: 150,
    };
    (designAnalysis.decorations || []).forEach((d) => {
      if (decorationCosts[d]) totalPrice += decorationCosts[d];
    });

    return {
      basePrice,
      totalEstimated: Math.round(totalPrice),
      priceRange: {
        min: Math.round(totalPrice * 0.8),
        max: Math.round(totalPrice * 1.2),
      },
      factors: {
        occasion: designAnalysis.occasion,
        size: designAnalysis.size,
        complexity: specifications.complexity,
        decorations: (designAnalysis.decorations || []).length,
      },
      note:
        "Precio estimado. El costo final puede variar según especificaciones exactas.",
    };
  } catch (error) {
    console.error("Error calculando precio:", error);
    return {
      totalEstimated: "A consultar",
      note: "Contáctanos para un presupuesto detallado",
    };
  }
};

/**
 * Sugerencias de diseño adicionales (reglas simples).
 */
export const generateDesignSuggestions = async (designAnalysis) => {
  const suggestions = [];

  if (designAnalysis.occasion === "cumpleanos") {
    suggestions.push("Considera agregar velas personalizadas.");
    suggestions.push("¿Te gustaría incluir el nombre del festejado?");
  }

  if (designAnalysis.occasion === "boda") {
    suggestions.push("Podemos crear un topper personalizado con los nombres.");
    suggestions.push("Las flores naturales dan un toque muy elegante.");
  }

  if ((designAnalysis.colors || []).length === 0) {
    suggestions.push(
      "Podemos sugerir una paleta de colores que combine con la ambientación del evento."
    );
  } else if (designAnalysis.colors.length === 1) {
    suggestions.push(
      "Podemos sumar un color complementario para más contraste."
    );
  }

  if (designAnalysis.theme === "princesa") {
    suggestions.push("Podemos incluir una corona comestible como decoración.");
    suggestions.push("Los tonos rosa y dorado suelen funcionar muy bien.");
  }

  if (designAnalysis.theme === "superhéroe" || designAnalysis.theme === "superheroe") {
    suggestions.push("Podemos crear el logo del superhéroe favorito.");
    suggestions.push("Los colores vibrantes son ideales para este tema.");
  }

  if (!designAnalysis.size) {
    suggestions.push(
      "Decime para cuántas personas es la torta y te sugiero el tamaño ideal."
    );
  }

  if ((designAnalysis.flavors || []).length === 0) {
    suggestions.push(
      "Si tenés un sabor favorito, contamos y te proponemos combinaciones."
    );
  }

  return suggestions;
};

/**
 * Complejidad del diseño (scoring simple).
 */
export const calculateComplexity = (designAnalysis) => {
  let complexityScore = 0;

  if (designAnalysis.theme) complexityScore += 1;
  if (designAnalysis.occasion === "boda") complexityScore += 2;
  complexityScore += (designAnalysis.decorations || []).length;
  complexityScore += (designAnalysis.colors || []).length * 0.5;

  if (designAnalysis.size === "extra_large") complexityScore += 2;
  if (designAnalysis.size === "large") complexityScore += 1;

  if (complexityScore <= 2) return "low";
  if (complexityScore <= 4) return "medium";
  if (complexityScore <= 6) return "high";
  return "very_high";
};

export const getBasePrice = (size) => {
  const basePrices = {
    small: 800,
    medium: 1200,
    large: 1800,
    extra_large: 2500,
  };
  return basePrices[size] || 1000;
};

export const getSuggestedIngredients = async (designAnalysis) => {
  const ingredients = ["Harina premium", "Huevos frescos", "Mantequilla", "Azúcar"];

  if ((designAnalysis.flavors || []).includes("chocolate")) {
    ingredients.push("Cacao premium", "Chocolate belga");
  }
  if (
    (designAnalysis.flavors || []).includes("vainilla")
  ) {
    ingredients.push("Esencia de vainilla natural");
  }
  if (
    (designAnalysis.flavors || []).includes("fresa") ||
    (designAnalysis.flavors || []).includes("frutilla")
  ) {
    ingredients.push("Frutillas frescas", "Mermelada artesanal");
  }
  if ((designAnalysis.decorations || []).includes("fondant")) {
    ingredients.push("Fondant premium");
  }
  if (
    (designAnalysis.decorations || []).includes("flores de azúcar") ||
    (designAnalysis.decorations || []).includes("flores de azucar")
  ) {
    ingredients.push("Azúcar glas", "Colorantes de grado alimenticio");
  }

  return ingredients;
};

export const getDefaultSpecifications = (_designAnalysis) => {
  return {
    preparationTime: "24-48 horas",
    advanceNotice: "48 horas",
    portions: "A determinar según tamaño",
    basePrice: 1000,
    complexity: "medium",
    ingredients: ["Ingredientes premium", "Decoración personalizada"],
  };
};

export const getFallbackCakeDesign = async (_userMessage) => {
  return {
    description:
      "Basándonos en tu pedido, podemos diseñar una torta personalizada con ingredientes premium y decoración artesanal, ajustada a tu ocasión, colores y sabores preferidos.",
    design: {
      theme: "personalizada",
      occasion: "especial",
      colors: ["a definir"],
      size: "a consultar",
      decorations: ["decoración personalizada"],
      flavors: ["a elección"],
    },
    specifications: {
      preparationTime: "24-48 horas",
      advanceNotice: "48 horas mínimo",
      portions: "Según requerimiento",
    },
    imageUrl: null, // 🔕 sin imagen
    estimatedPrice: {
      totalEstimated: "A consultar",
      note: "El precio se determina según especificaciones exactas",
    },
    suggestions: [
      "Contanos la cantidad de personas para sugerir tamaño.",
      "Podemos crear un diseño completamente único.",
      "Trabajamos con ingredientes premium.",
    ],
  };
};
