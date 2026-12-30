// src/main.jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

// Al abrirse, la app muestra la copia guardada en el dispositivo y, si hay una versión nueva, la descarga
// de fondo. Cuando queda lista recargamos; si no, recién se vería la próxima vez que se abra.
// En la primera visita no hay controller y no hace falta. El entrenamiento a medio cargar no se pierde.
if (navigator.serviceWorker?.controller) {
  navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
