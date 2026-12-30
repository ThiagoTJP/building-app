// src/data/sync.js
// Escrituras a la nube y aviso de errores

const ERROR_EVENT = "app-error";

export const notifyError = (message) =>
  window.dispatchEvent(new CustomEvent(ERROR_EVENT, { detail: message }));

export function onAppError(fn) {
  const handler = (e) => fn(e.detail);
  window.addEventListener(ERROR_EVENT, handler);
  return () => window.removeEventListener(ERROR_EVENT, handler);
}

// Firestore guarda primero en el dispositivo y sube el cambio cuando hay señal. La promesa recién se
// cumple cuando responde el servidor: esperarla traba la app sin conexión. Solo avisamos si lo rechaza.
export function send(write) {
  Promise.resolve().then(write).catch((err) => {
    console.error("La nube rechazó un cambio:", err);
    notifyError("No se pudo guardar el último cambio. Probá de nuevo.");
  });
}
