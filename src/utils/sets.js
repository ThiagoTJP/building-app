// src/utils/sets.js
// Reglas compartidas sobre las series. Peso 0 = peso corporal.

export const emptySet = () => ({ reps: "", weight: "", type: "normal", rpe: "" });

const filled   = (v) => v !== "" && v != null;
// Un peso sugerido que nadie tocó no cuenta como cargado: esa serie todavía no se hizo
const isLoaded = (s) => filled(s.reps) || (filled(s.weight) && !s.suggested);

// Serie sin hacer, con el peso ya propuesto
const suggestSet = (weight, type = "normal") => ({ ...emptySet(), weight: String(weight ?? 0), type, suggested: true });

// Las series de la última sesión de un ejercicio, para completar solo las repeticiones.
// workouts viene ordenado del más reciente al más viejo.
export function suggestSets(workouts, exerciseId, keepType) {
  for (const w of workouts) {
    const sets = (w.entries ?? []).find((e) => e.exerciseId === exerciseId)?.sets;
    if (sets?.length) return sets.map((s) => suggestSet(s.weight, keepType ? s.type : "normal"));
  }
  return [emptySet()];
}

// Serie que se suma a mano: repite el peso de la anterior
export function nextSet(sets) {
  const last = sets[sets.length - 1];
  return last && filled(last.weight) ? suggestSet(last.weight) : emptySet();
}

export const hasLoadedSets = (entries) => Object.values(entries ?? {}).some((sets) => sets.some(isLoaded));

// El calentamiento no cuenta para récords ni para el progreso
export const workingSets = (sets) => (sets ?? []).filter((s) => s.type !== "warmup");
export const maxWeight   = (sets) => Math.max(0, ...workingSets(sets).map((s) => s.weight ?? 0));

export const weightLabel = (weight) => (weight ? `${weight} kg` : "corporal");

// Convierte lo cargado en el formulario en lo que se guarda, o devuelve qué falta completar.
// usesWeight(exerciseId): si ese ejercicio ya se hizo con peso, un kg vacío es un olvido.
export function buildEntries(list, usesWeight = () => false) {
  const entries = [];

  for (const { exerciseId, exerciseName, sets } of list) {
    const loaded = sets.filter(isLoaded);
    if (loaded.length === 0) continue;
    const weighted = usesWeight(exerciseId) || loaded.some((s) => Number(s.weight) > 0);

    for (const s of loaded) {
      const where = `${exerciseName}, serie ${sets.indexOf(s) + 1}`;
      if (!(Number(s.reps) >= 1))         return { error: `Faltan las repeticiones en ${where}.` };
      if (Number(s.weight) < 0)           return { error: `El peso no puede ser negativo en ${where}.` };
      if (!filled(s.weight) && weighted)  return { error: `Falta el peso en ${where}. Si fue con peso corporal, poné 0.` };
    }

    entries.push({
      exerciseId, exerciseName,
      sets: loaded.map((s) => ({
        reps:   Number(s.reps),
        weight: Number(s.weight),
        type:   s.type ?? "normal",
        rpe:    filled(s.rpe) ? Number(s.rpe) : null,
      })),
    });
  }

  return entries.length ? { entries } : { error: "Cargá al menos una serie con repeticiones." };
}
