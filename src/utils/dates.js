// src/utils/dates.js
// Un día de entrenamiento es un texto "AAAA-MM-DD". En la base se guarda como la medianoche UTC de
// ese día, así que se lee en UTC: en hora local (Argentina, UTC-3) caería en el día anterior.

const pad = (n) => String(n).padStart(2, "0");

export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayKey = () => dayKey(new Date());

export function workoutDay(workout) {
  const d = workout.date?.toDate ? workout.date.toDate() : new Date(workout.date);
  return d.toISOString().slice(0, 10);
}

// "AAAA-MM-DD" → Date de ese mismo día en hora local, para mostrarlo o hacer cuentas
export function dayToDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const formatDay = (key, options) => dayToDate(key).toLocaleDateString("es-AR", options);

export function addDays(key, days) {
  const d = dayToDate(key);
  d.setDate(d.getDate() + days);
  return dayKey(d);
}

// Lunes de la semana a la que pertenece el día
export const weekStart = (key) => addDays(key, -((dayToDate(key).getDay() + 6) % 7));
