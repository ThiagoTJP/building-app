// src/constants/templates.js
// Plantillas predefinidas. Ejercicios referenciados por NOMBRE,
// se resuelven a IDs reales en runtime comparando con el array del usuario.

export const TEMPLATES = [
  {
    id: "tpl_fullbody_beginner",
    name: "Full Body — Principiante",
    level: "Principiante",
    description: "Rutina de cuerpo completo ideal para empezar. 3 días por semana con los movimientos más importantes.",
    emoji: "🌱",
    exerciseNames: [
      "Sentadilla",
      "Press Banca",
      "Remo con Barra",
      "Press Militar",
      "Curl con Barra",
      "Extensión en Polea",
      "Plancha",
    ],
  },
  {
    id: "tpl_push",
    name: "Push (Empuje)",
    level: "Intermedio",
    description: "Pecho, hombros y tríceps. Primera jornada del sistema Push/Pull/Legs.",
    emoji: "💪",
    exerciseNames: [
      "Press Banca",
      "Press Banca Inclinado",
      "Press Militar",
      "Press Arnold",
      "Elevaciones Laterales",
      "Fondos en Paralelas",
      "Extensión en Polea",
      "Press Francés",
    ],
  },
  {
    id: "tpl_pull",
    name: "Pull (Jalón)",
    level: "Intermedio",
    description: "Espalda y bíceps. Segunda jornada del sistema Push/Pull/Legs.",
    emoji: "🔙",
    exerciseNames: [
      "Dominadas",
      "Remo con Barra",
      "Jalón al Pecho",
      "Remo en Polea",
      "Remo con Mancuerna",
      "Curl con Barra",
      "Curl con Mancuernas",
      "Curl Martillo",
    ],
  },
  {
    id: "tpl_legs",
    name: "Legs (Piernas)",
    level: "Intermedio",
    description: "Cuádriceps, isquiotibiales y gemelos. Tercera jornada del sistema Push/Pull/Legs.",
    emoji: "🦵",
    exerciseNames: [
      "Sentadilla",
      "Prensa de Piernas",
      "Peso Muerto Rumano",
      "Extensión de Cuádriceps",
      "Curl de Isquiotibiales",
      "Zancadas",
      "Elevación de Gemelos",
    ],
  },
  {
    id: "tpl_upper",
    name: "Upper Body",
    level: "Intermedio",
    description: "Tren superior completo. Ideal para rutinas de 4 días Upper/Lower.",
    emoji: "⬆️",
    exerciseNames: [
      "Press Banca",
      "Remo con Barra",
      "Press Militar",
      "Dominadas",
      "Aperturas con Mancuernas",
      "Curl con Mancuernas",
      "Extensión en Polea",
    ],
  },
];

export const LEVEL_COLORS = {
  "Principiante": { color: "#52e09c", bg: "#52e09c18", border: "#52e09c40" },
  "Intermedio":   { color: "#c9963a", bg: "#c9963a18", border: "#c9963a40" },
  "Avanzado":     { color: "#ef4444", bg: "#ef444418", border: "#ef444440" },
};
