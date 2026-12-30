// src/hooks/useFirestore.js
import { useState, useEffect } from "react";
import {
  collection, addDoc, onSnapshot, query,
  orderBy, deleteDoc, updateDoc, doc,
  Timestamp, writeBatch, getDocs,
} from "firebase/firestore";
import { db } from "../firebase";
import { DEFAULT_EXERCISES } from "../data/defaultExercises";
import { send, notifyError } from "../data/sync";
import {
  GUEST_UID, watchGuestData, seedGuestExercises,
  addGuestItem, updateGuestItem, deleteGuestItem, deleteGuestExerciseWithCascade,
} from "../data/guestStore";

// Todas las colecciones viven bajo /users/{uid}/ para aislar datos por usuario
const userCol = (uid, col) => collection(db, "users", uid, col);
const userDoc = (uid, col, id) => doc(db, "users", uid, col, id);

// Sin cuenta no hay Firestore: los datos se guardan en el dispositivo (guestStore)
const isGuest = (uid) => uid === GUEST_UID;
const byName  = (a, b) => a.name.localeCompare(b.name, "es");
const byDate  = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

// Sin esto, un error de lectura dejaba la pantalla cargando para siempre
const onLoadError = (setLoading) => (err) => {
  console.error("No se pudieron cargar los datos:", err);
  setLoading(false);
  notifyError("No se pudieron cargar tus datos. Revisá tu conexión y recargá la app.");
};

// ─── EXERCISES ────────────────────────────────────────────────────────────────
export function useExercises(uid) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    if (!uid) return;
    if (isGuest(uid)) {
      return watchGuestData((data) => {
        if (data.exercises.length === 0) { seedGuestExercises(); return; }
        setExercises([...data.exercises].sort(byName));
        setLoading(false);
      });
    }
    const q = query(userCol(uid, "exercises"), orderBy("name"));
    let seeded = false;
    const unsub = onSnapshot(q, { includeMetadataChanges: true }, (snap) => {
      if (snap.empty && !seeded) {
        // Sin señal, un teléfono nuevo ve la lista vacía aunque la cuenta tenga ejercicios.
        // Solo el servidor puede confirmar que es una cuenta nueva.
        if (!snap.metadata.fromCache) { seeded = true; seedDefaultExercises(uid); }
        return;
      }
      setExercises(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, onLoadError(setLoading));
    return unsub;
  }, [uid]);

  const addExercise = async (name, category = "Personalizado") => {
    if (!name.trim() || !uid) return;
    if (isGuest(uid)) return addGuestItem("exercises", { name: name.trim(), category, isDefault: false });
    send(() => addDoc(userCol(uid, "exercises"), {
      name: name.trim(), category, isDefault: false, createdAt: Timestamp.now(),
    }));
  };

  const deleteExercise = async (id) => {
    if (!uid) return;
    if (isGuest(uid)) return deleteGuestItem("exercises", id);
    send(() => deleteDoc(userDoc(uid, "exercises", id)));
  };


  const updateExercise = async (id, name, category) => {
    if (!uid) return;
    if (isGuest(uid)) return updateGuestItem("exercises", id, { name: name.trim(), category });
    send(() => updateDoc(userDoc(uid, "exercises", id), { name: name.trim(), category }));
  };

  // Elimina el ejercicio y lo saca de todas las rutinas del usuario
  const deleteExerciseWithCascade = async (id) => {
    if (!uid) return;
    if (isGuest(uid)) return deleteGuestExerciseWithCascade(id);
    send(async () => {
      // 1. Buscar todas las rutinas que contienen este ejercicio
      const routinesSnap = await getDocs(userCol(uid, "routines"));
      const batch = writeBatch(db);
      routinesSnap.forEach((r) => {
        const ids = r.data().exerciseIds ?? [];
        if (ids.includes(id)) {
          batch.update(userDoc(uid, "routines", r.id), {
            exerciseIds: ids.filter((eid) => eid !== id),
          });
        }
      });
      // 2. Eliminar el ejercicio
      batch.delete(userDoc(uid, "exercises", id));
      await batch.commit();
    });
  };

  return { exercises, loading, addExercise, updateExercise, deleteExercise, deleteExerciseWithCascade };
}

function seedDefaultExercises(uid) {
  const batch = writeBatch(db);
  DEFAULT_EXERCISES.forEach((ex) => {
    const ref = doc(userCol(uid, "exercises"));
    batch.set(ref, { name: ex.name, originalName: ex.name, category: ex.category, isDefault: true, createdAt: Timestamp.now() });
  });
  send(() => batch.commit());
}

// ─── ROUTINES ─────────────────────────────────────────────────────────────────
export function useRoutines(uid) {
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!uid) return;
    if (isGuest(uid)) {
      return watchGuestData((data) => {
        setRoutines([...data.routines].sort(byName));
        setLoading(false);
      });
    }
    const q = query(userCol(uid, "routines"), orderBy("name"));
    const unsub = onSnapshot(q, (snap) => {
      setRoutines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, onLoadError(setLoading));
    return unsub;
  }, [uid]);

  const addRoutine = async (name, exerciseIds = []) => {
    if (!name.trim() || !uid) return;
    if (isGuest(uid)) return addGuestItem("routines", { name: name.trim(), exerciseIds });
    send(() => addDoc(userCol(uid, "routines"), {
      name: name.trim(), exerciseIds, createdAt: Timestamp.now(),
    }));
  };

  const updateRoutine = async (id, exerciseIds) => {
    if (!uid) return;
    if (isGuest(uid)) return updateGuestItem("routines", id, { exerciseIds });
    send(() => updateDoc(userDoc(uid, "routines", id), { exerciseIds }));
  };

  const deleteRoutine = async (id) => {
    if (!uid) return;
    if (isGuest(uid)) return deleteGuestItem("routines", id);
    send(() => deleteDoc(userDoc(uid, "routines", id)));
  };

  return { routines, loading, addRoutine, updateRoutine, deleteRoutine };
}

// ─── WORKOUTS ─────────────────────────────────────────────────────────────────
export function useWorkouts(uid) {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!uid) return;
    if (isGuest(uid)) {
      return watchGuestData((data) => {
        setWorkouts([...data.workouts].sort(byDate));
        setLoading(false);
      });
    }
    const q = query(userCol(uid, "workouts"), orderBy("date", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setWorkouts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, onLoadError(setLoading));
    return unsub;
  }, [uid]);

  const addWorkout = async ({ routineId, routineName, date, entries, notes = "" }) => {
    if (!uid) return;
    if (isGuest(uid)) {
      return addGuestItem("workouts", {
        routineId, routineName, date: new Date(date).toISOString(), entries, notes: notes ?? "",
      });
    }
    send(() => addDoc(userCol(uid, "workouts"), {
      routineId, routineName,
      date: Timestamp.fromDate(new Date(date)),
      entries,
      notes: notes ?? "",
      createdAt: Timestamp.now(),
    }));
  };

  const deleteWorkout = async (id) => {
    if (!uid) return;
    if (isGuest(uid)) return deleteGuestItem("workouts", id);
    send(() => deleteDoc(userDoc(uid, "workouts", id)));
  };

  return { workouts, loading, addWorkout, deleteWorkout };
}

// ─── UPDATE WORKOUT (edición) ─────────────────────────────────────────────────
export async function updateWorkoutDoc(uid, id, { date, entries, notes = "" }) {
  if (isGuest(uid)) return updateGuestItem("workouts", id, { date: new Date(date).toISOString(), entries, notes });
  send(() => updateDoc(userDoc(uid, "workouts", id), {
    date: Timestamp.fromDate(new Date(date)),
    entries,
    notes,
  }));
}
