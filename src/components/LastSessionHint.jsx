// src/components/LastSessionHint.jsx
// Muestra el historial reciente de un ejercicio específico dentro del formulario
import { useMemo } from "react";
import { History } from "lucide-react";
import { workoutDay, formatDay } from "../utils/dates";
import { maxWeight, weightLabel } from "../utils/sets";

export function LastSessionHint({ exerciseId, workouts }) {
  // Buscar las últimas 2 sesiones donde aparece este ejercicio
  const sessions = useMemo(() => {
    const results = [];
    for (const w of workouts) {
      const entry = (w.entries ?? []).find((e) => e.exerciseId === exerciseId);
      if (!entry?.sets?.length) continue;
      results.push({
        dateStr: formatDay(workoutDay(w), { day: "numeric", month: "short" }),
        sets:    entry.sets,
        maxKg:   maxWeight(entry.sets),
      });
      if (results.length === 2) break; // solo las 2 más recientes
    }
    return results;
  }, [exerciseId, workouts]);

  if (!sessions.length) return null;

  return (
    <div className="last-session-hint">
      <div className="last-session-label">
        <History size={12} />
        Última vez
      </div>
      <div className="last-session-rows">
        {sessions.map((s, i) => (
          <div key={i} className="last-session-row">
            <span className="last-session-date">{s.dateStr}</span>
            <div className="last-session-sets">
              {s.sets.map((set, si) => (
                <span key={si} className="last-session-set">
                  {set.reps}×{weightLabel(set.weight)}
                </span>
              ))}
            </div>
            {s.maxKg > 0 && <span className="last-session-max">Max {s.maxKg}kg</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
