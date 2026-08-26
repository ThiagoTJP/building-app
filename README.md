# 🏋️ Building — Gym Tracker

PWA para seguimiento de entrenamientos. React + Firebase.

![Stack](https://img.shields.io/badge/React-18-blue) ![Firebase](https://img.shields.io/badge/Firebase-10-orange) ![PWA](https://img.shields.io/badge/PWA-offline-green)

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite |
| Base de datos | Firebase Firestore (NoSQL) |
| Auth | Firebase Auth (Google Sign-In) |
| Hosting | Firebase Hosting |
| Gráficos | Recharts |
| Estilos | Vanilla CSS + variables |
| PWA | vite-plugin-pwa + Workbox |

---

## Funcionalidades

**Ejercicios**
- 37 ejercicios predeterminados en 7 categorías (Pecho, Espalda, Hombros, Bíceps, Tríceps, Piernas, Core)
- Crear, editar y eliminar ejercicios
- Eliminación en cascada: al borrar un ejercicio se remueve de todas las rutinas automáticamente

**Rutinas**
- Crear rutinas personalizadas con selector de ejercicios por categoría
- 5 plantillas prediseñadas: Full Body, Push, Pull, Legs, Upper Body
- Las plantillas se cargan desde constantes locales (0 lecturas a Firestore)

**Registro de entrenamiento**
- Series con reps y peso por ejercicio
- Historial de la sesión anterior visible mientras registrás
- Notas de sesión colapsables
- Borrador persistido en localStorage (no se pierde al cambiar de pestaña)
- Detección automática de récords personales con modal animado

**Funciones avanzadas** *(toggle en Perfil)*
- RIR (Reps In Reserve) por serie
- Tipo de serie: Normal / Calentamiento / Fallo / Drop-set
- Timer automático al agregar una serie

**Historial**
- Ver y editar cualquier sesión guardada
- Confirmación antes de eliminar

**Gráfico de progreso**
- Doble eje Y: peso máximo (línea) + repeticiones (barras)
- Filtros por Semana / Mes / Año
- Paleta de colores personalizable

**Calendario**
- Días entrenados resaltados, al tocar muestra el detalle editable
- Stats: racha actual, días del mes, total histórico

**Temporizador de descanso**
- Presets (45s / 60s / 90s / 2min) + tiempo personalizado
- Círculo SVG animado + vibración al terminar
- Timer automático opcional al agregar series

**PWA**
- Instalable en iOS y Android
- Funciona offline con IndexedDB — sincroniza al volver a conectarse

---

## Arquitectura

```
src/
├── components/
│   ├── WorkoutLogger.jsx    # Registro de entrenamientos
│   ├── RoutineManager.jsx   # Gestión de rutinas + plantillas
│   ├── ExerciseManager.jsx  # Gestión de ejercicios
│   ├── ProgressChart.jsx    # Gráficos con Recharts
│   ├── CalendarView.jsx     # Calendario mensual
│   ├── RestTimer.jsx        # Temporizador de descanso
│   ├── ProfileSettings.jsx  # Preferencias del usuario
│   ├── PRModal.jsx          # Modal de récord personal
│   └── AuthGate.jsx         # Pantalla de login
├── hooks/
│   ├── useFirestore.js      # CRUD Firestore por usuario
│   ├── useAuth.js           # Firebase Auth
│   └── useUserPrefs.js      # Preferencias (Firestore + localStorage)
├── constants/
│   └── templates.js         # Rutinas prediseñadas (sin Firestore)
└── data/
    └── defaultExercises.js  # 37 ejercicios predeterminados
```

**Estructura Firestore**
```
/users/{uid}/
  ├── exercises/   { name, category, originalName, isDefault }
  ├── routines/    { name, exerciseIds[] }
  ├── workouts/    { routineId, date, entries[], notes }
  └── prefs/settings { advancedTrackingEnabled, showRIR, showSetType, autoTimer }

