// src/data/importGuestData.js
// Pasa los datos del modo invitado a la cuenta de Google /users/{uid}
import { collection, doc, getDocsFromServer, Timestamp, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { readGuestData, clearGuestData, GUEST_UID } from "./guestStore";
import { loadDraft, saveDraft, clearDraft } from "./draft";

const BATCH_LIMIT = 400; // Firestore admite hasta 500 escrituras por batch

const normalize = (str) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const toTimestamp = (iso) => Timestamp.fromDate(new Date(iso));

export async function importGuestData(uid) {
  const { exercises, routines, workouts } = readGuestData();

  // Desde el servidor: con la caché vacía parecería una cuenta nueva y duplicaríamos ejercicios
  const snap     = await getDocsFromServer(collection(db, "users", uid, "exercises"));
  const existing = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const used = new Set([
    ...routines.flatMap((r) => r.exerciseIds ?? []),
    ...workouts.flatMap((w) => (w.entries ?? []).map((e) => e.exerciseId)),
  ]);

  // Ejercicio invitado → ejercicio de la cuenta. Si ya existe se reutiliza; si no, se crea.
  const exerciseId = {};
  const newExercises = [];
  exercises.forEach((ex) => {
    const match =
      existing.find((e) => normalize(e.name) === normalize(ex.name)) ??
      existing.find((e) => ex.originalName && e.originalName === ex.originalName);
    exerciseId[ex.id] = match?.id ?? ex.id;
    // En una cuenta con ejercicios no revivimos los que vienen por defecto y nadie usó
    const wanted = existing.length === 0 || !ex.isDefault || used.has(ex.id);
    if (!match && wanted) newExercises.push(ex);
  });
  const mapId = (id) => exerciseId[id] ?? id;

  // Se conservan los ids: si algo falla a mitad de camino, reintentar no duplica nada
  const writes = [
    ...newExercises.map(({ id, ...ex }) => ["exercises", id, { ...ex, createdAt: toTimestamp(ex.createdAt) }]),
    ...routines.map(({ id, ...r }) => ["routines", id, {
      ...r, exerciseIds: (r.exerciseIds ?? []).map(mapId), createdAt: toTimestamp(r.createdAt),
    }]),
    ...workouts.map(({ id, ...w }) => ["workouts", id, {
      ...w,
      date:      toTimestamp(w.date),
      entries:   (w.entries ?? []).map((e) => ({ ...e, exerciseId: mapId(e.exerciseId) })),
      createdAt: toTimestamp(w.createdAt),
    }]),
  ];

  for (let i = 0; i < writes.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    writes.slice(i, i + BATCH_LIMIT).forEach(([col, id, data]) => batch.set(doc(db, "users", uid, col, id), data));
    await batch.commit();
  }

  moveDraft(uid, mapId);
  clearDraft(GUEST_UID);
  clearGuestData();
}

// Un entrenamiento a medio cargar también pasa a la cuenta, salvo que ya tenga otro en curso
function moveDraft(uid, mapId) {
  const draft = loadDraft(GUEST_UID);
  if (!draft?.routineId || loadDraft(uid)?.routineId) return;
  const entries = Object.fromEntries(Object.entries(draft.entries ?? {}).map(([id, sets]) => [mapId(id), sets]));
  saveDraft(uid, { ...draft, entries });
}
