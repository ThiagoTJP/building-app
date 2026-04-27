# 🏋️ GymTrack — Guía de Setup y Deploy

## Estructura de archivos

```
gym-tracker/
├── public/
│   └── dumbbell.svg           ← ícono de la app (podés bajarlo de lucide.dev)
├── src/
│   ├── components/
│   │   ├── ExerciseManager.jsx   ← gestión de ejercicios
│   │   ├── WorkoutLogger.jsx     ← registro de entrenamientos
│   │   └── ProgressChart.jsx    ← gráficos de progreso
│   ├── hooks/
│   │   └── useFirestore.js      ← toda la lógica con Firebase
│   ├── App.jsx                  ← shell + navegación
│   ├── firebase.js              ← configuración Firebase ⚠️ editá esto
│   ├── index.css                ← estilos
│   └── main.jsx                 ← entry point
├── firebase.json                ← config de Firebase Hosting
├── firestore.rules              ← reglas de seguridad
├── index.html
├── package.json
└── vite.config.js
```

---

## Estructura de Firestore

```
firestore/
├── exercises/              (colección)
│   └── {exerciseId}/       (documento)
│       ├── name: string
│       └── createdAt: Timestamp
│
└── workouts/               (colección)
    └── {workoutId}/        (documento)
        ├── exerciseId: string
        ├── exerciseName: string    ← desnormalizado
        ├── date: Timestamp
        ├── sets: Array<{reps: number, weight: number}>
        ├── totalVolume: number     ← sum(reps × weight)
        ├── maxWeight: number       ← max de la sesión
        └── createdAt: Timestamp
```

---

## Parte 1 — Crear el proyecto en Firebase

1. Andá a [https://console.firebase.google.com](https://console.firebase.google.com) y creá un nuevo proyecto.
2. En el proyecto, hacé clic en **"Agregar app"** → **Web** (ícono `</>`).
3. Registrá la app (ponele un nombre, ej. `gym-tracker`).
4. Copiá el objeto `firebaseConfig` que te muestra.
5. Pegalo en `src/firebase.js` reemplazando los valores de ejemplo.

### Crear Firestore

1. En el panel izquierdo del proyecto → **Firestore Database** → **Crear base de datos**.
2. Elegí **modo producción** y la región más cercana (ej. `southamerica-east1`).
3. Luego, en la pestaña **Reglas**, pegá el contenido de `firestore.rules`.

---

## Parte 2 — Correr localmente

### Pre-requisitos

- Node.js 18+ instalado ([nodejs.org](https://nodejs.org))
- npm (viene con Node)

### Pasos

```bash
# 1. Entrá a la carpeta del proyecto
cd gym-tracker

# 2. Instalá las dependencias
npm install

# 3. Corré el servidor de desarrollo
npm run dev
```

Abrí [http://localhost:5173](http://localhost:5173) en tu navegador.

---

## Parte 3 — Deploy en Firebase Hosting

### Pre-requisitos

- Tener instalado Node.js y haber corrido `npm install`
- Tener una cuenta de Google

### Paso a paso

```bash
# 1. Instalá Firebase CLI globalmente
npm install -g firebase-tools

# 2. Iniciá sesión con tu cuenta de Google
firebase login

# 3. Asociá tu proyecto de Firebase (dentro de la carpeta gym-tracker)
firebase use --add
# → Te va a pedir que selecciones tu proyecto de la lista
# → Ponele el alias "default"

# 4. Compilá la app para producción
npm run build
# Esto genera la carpeta /dist con los archivos optimizados

# 5. Deployá a Firebase Hosting
firebase deploy --only hosting
```

Al final del proceso, la CLI te da una URL pública del estilo:
```
✔  Hosting URL: https://TU-PROJECT-ID.web.app
```

¡Abrí esa URL desde tu celular y listo!

### Para futuros deploys

Cada vez que hagas cambios y quieras actualizar:

```bash
npm run build
firebase deploy --only hosting
```

---

## Tips para usar desde el celular

- Agregá la URL a la pantalla de inicio como **PWA**: en Safari iOS tocá el ícono de compartir → "Agregar a pantalla de inicio". En Chrome Android: menú → "Agregar a pantalla de inicio".
- La app guarda todo en la nube, podés usarla desde cualquier dispositivo.

---

## Próximos pasos sugeridos

- **Autenticación**: Agregar Firebase Auth (Google Sign-In) para que los datos sean privados por usuario.
- **PWA offline**: Agregar un Service Worker con Vite PWA plugin para que funcione sin internet.
- **Múltiples rutinas**: Agrupar ejercicios en rutinas (Push/Pull/Legs, etc.).
