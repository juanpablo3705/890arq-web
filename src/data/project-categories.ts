import { CategoryId, CategoryTheme } from "@/types/domain";

// categorias oficiales de proyectos segun tipologias
export const CATEGORIES: CategoryId[] = [
  "Arquitectura",
  "Regularización",
  "Construcción",
  "Especialidades técnicas",
  "Viviendas modulares",
];

// paleta por categoria para franja vertical, caja de id y highlight del menu
export const CATEGORY_THEMES: Record<CategoryId, CategoryTheme> = {
  Arquitectura: {
    highlightBg: "#000000",
    highlightText: "#FFFFFF",
    boxBorder: "#000000",
    boxText: "#000000",
    hoverAccent: "#000000",
  },
  Regularización: {
    highlightBg: "#E60000",
    highlightText: "#FFFFFF",
    boxBorder: "#E60000",
    boxText: "#E60000",
    hoverAccent: "#E60000",
  },
  Construcción: {
    highlightBg: "#FFD932",
    highlightText: "#000000",
    boxBorder: "#B08800",
    boxText: "#8A6900",
    hoverAccent: "#D4A700",
  },
  "Especialidades técnicas": {
    highlightBg: "#004D80",
    highlightText: "#FFFFFF",
    boxBorder: "#004D80",
    boxText: "#004D80",
    hoverAccent: "#004D80",
  },
  "Viviendas modulares": {
    highlightBg: "#737373",
    highlightText: "#FFFFFF",
    boxBorder: "#737373",
    boxText: "#737373",
    hoverAccent: "#737373",
  },
};
