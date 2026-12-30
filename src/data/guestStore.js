// src/data/guestStore.js
// Datos del modo invitado: viven solo en este dispositivo (localStorage)
import { DEFAULT_EXERCISES } from "./defaultExercises";

export const GUEST_UID = "guest";

const DATA_KEY = "guest_data";

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function readGuestData() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(DATA_KEY) || "null"); } catch {}
  return { exercises: [], routines: [], workouts: [], prefs: {}, ...saved };
}

const listeners = new Set();

function write(data) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  listeners.forEach((fn) => fn());
}

// Llama a fn ahora y en cada cambio (también si el cambio viene de otra pestaña)
export function watchGuestData(fn) {
  const notify    = () => fn(readGuestData());
  const onStorage = (e) => { if (e.key === DATA_KEY) notify(); };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  notify();
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function addGuestItem(col, item) {
  const data = readGuestData();
  write({ ...data, [col]: [...data[col], { ...item, id: newId(), createdAt: new Date().toISOString() }] });
}

export function updateGuestItem(col, id, patch) {
  const data = readGuestData();
  write({ ...data, [col]: data[col].map((it) => (it.id === id ? { ...it, ...patch } : it)) });
}

export function deleteGuestItem(col, id) {
  const data = readGuestData();
  write({ ...data, [col]: data[col].filter((it) => it.id !== id) });
}

export function deleteGuestExerciseWithCascade(id) {
  const data = readGuestData();
  write({
    ...data,
    exercises: data.exercises.filter((ex) => ex.id !== id),
    routines:  data.routines.map((r) => ({
      ...r, exerciseIds: (r.exerciseIds ?? []).filter((exId) => exId !== id),
    })),
  });
}

export function seedGuestExercises() {
  const createdAt = new Date().toISOString();
  write({
    ...readGuestData(),
    exercises: DEFAULT_EXERCISES.map((ex) => ({
      id: newId(), name: ex.name, originalName: ex.name, category: ex.category, isDefault: true, createdAt,
    })),
  });
}

export function setGuestPref(field, val) {
  const data = readGuestData();
  write({ ...data, prefs: { ...data.prefs, [field]: val } });
}

// ¿Hay algo que valga la pena pasar a una cuenta? (los ejercicios por defecto no cuentan)
export function hasGuestContent() {
  const { exercises, routines, workouts } = readGuestData();
  return workouts.length > 0 || routines.length > 0 || exercises.some((ex) => !ex.isDefault);
}

export function clearGuestData() {
  localStorage.removeItem(DATA_KEY);
  listeners.forEach((fn) => fn());
}
