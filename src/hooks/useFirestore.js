// src/hooks/useFirestore.js
import { useState, useEffect } from "react";
import {
  collection, addDoc, onSnapshot, query,
  orderBy, deleteDoc, updateDoc, doc,
  Timestamp, writeBatch, getDocs,
} from "firebase/firestore";
import { db } from "../firebase";
import { DEFAULT_EXERCISES } from "../data/defaultExercises";

// Todas las colecciones viven bajo /users/{uid}/ para aislar datos por usuario
const userCol = (uid, col) => collection(db, "users", uid, col);
const userDoc = (uid, col, id) => doc(db, "users", uid, col, id);

// ─── EXERCISES ────────────────────────────────────────────────────────────────
export function useExercises(uid) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    if (!uid) return;
    const q = query(userCol(uid, "exercises"), orderBy("name"));
    const unsub = onSnapshot(q, async (snap) => {
      if (snap.empty) {
        await seedDefaultExercises(uid);
        return;
      }
      setExercises(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [uid]);

  const addExercise = async (name, category = "Personalizado") => {
    if (!name.trim() || !uid) return;
    await addDoc(userCol(uid, "exercises"), {
      name: name.trim(), category, isDefault: false, createdAt: Timestamp.now(),
    });
  };

  const deleteExercise = async (id) => {
    if (!uid) return;
    await deleteDoc(userDoc(uid, "exercises", id));
  };


  const updateExercise = async (id, name, category) => {
    if (!uid) return;
    await updateDoc(userDoc(uid, "exercises", id), { name: name.trim(), category });
  };

  // Elimina el ejercicio y lo saca de todas las rutinas del usuario
  const deleteExerciseWithCascade = async (id) => {
    if (!uid) return;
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
  };

  return { exercises, loading, addExercise, updateExercise, deleteExercise, deleteExerciseWithCascade };
}

async function seedDefaultExercises(uid) {
  const batch = writeBatch(db);
  DEFAULT_EXERCISES.forEach((ex) => {
    const ref = doc(userCol(uid, "exercises"));
    batch.set(ref, { name: ex.name, originalName: ex.name, category: ex.category, isDefault: true, createdAt: Timestamp.now() });
  });
  await batch.commit();
}

// ─── ROUTINES ─────────────────────────────────────────────────────────────────
export function useRoutines(uid) {
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!uid) return;
    const q = query(userCol(uid, "routines"), orderBy("name"));
    const unsub = onSnapshot(q, (snap) => {
      setRoutines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [uid]);

  const addRoutine = async (name, exerciseIds = []) => {
    if (!name.trim() || !uid) return;
    await addDoc(userCol(uid, "routines"), {
      name: name.trim(), exerciseIds, createdAt: Timestamp.now(),
    });
  };

  const updateRoutine = async (id, exerciseIds) => {
    if (!uid) return;
    await updateDoc(userDoc(uid, "routines", id), { exerciseIds });
  };

  const deleteRoutine = async (id) => {
    if (!uid) return;
    await deleteDoc(userDoc(uid, "routines", id));
  };

  return { routines, loading, addRoutine, updateRoutine, deleteRoutine };
}

// ─── WORKOUTS ─────────────────────────────────────────────────────────────────
export function useWorkouts(uid) {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!uid) return;
    const q = query(userCol(uid, "workouts"), orderBy("date", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setWorkouts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [uid]);

  const addWorkout = async ({ routineId, routineName, date, entries, notes = "" }) => {
    if (!uid) return;
    await addDoc(userCol(uid, "workouts"), {
      routineId, routineName,
      date: Timestamp.fromDate(new Date(date)),
      entries,
      notes: notes ?? "",
      createdAt: Timestamp.now(),
    });
  };

  const deleteWorkout = async (id) => {
    if (!uid) return;
    await deleteDoc(userDoc(uid, "workouts", id));
  };

  return { workouts, loading, addWorkout, deleteWorkout };
}

// ─── UPDATE WORKOUT (edición) ─────────────────────────────────────────────────
export async function updateWorkoutDoc(uid, id, { date, entries, notes = "" }) {
  await updateDoc(userDoc(uid, "workouts", id), {
    date: Timestamp.fromDate(new Date(date)),
    entries,
    notes,
  });
}
