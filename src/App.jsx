// src/App.jsx
import { useAuth }           from "./hooks/useAuth";
import { useUserPrefs }      from "./hooks/useUserPrefs";
import { AuthGate }          from "./components/AuthGate";
import { ExerciseManager }   from "./components/ExerciseManager";
import { RoutineManager }    from "./components/RoutineManager";
import { WorkoutLogger }     from "./components/WorkoutLogger";
import { ProgressChart }     from "./components/ProgressChart";
import { RestTimer }         from "./components/RestTimer";
import { CalendarView }      from "./components/CalendarView";
import { ProfileSettings }   from "./components/ProfileSettings";
import { useState, useEffect } from "react";
import {
  Dumbbell, PlusCircle, BarChart2,
  ListChecks, Layers, Loader,
  CalendarDays, UserCircle,
} from "lucide-react";

const TABS = [
  { id: "log",       label: "Registrar",  icon: PlusCircle  },
  { id: "routines",  label: "Rutinas",    icon: Layers      },
  { id: "exercises", label: "Ejercicios", icon: ListChecks  },
  { id: "progress",  label: "Progreso",   icon: BarChart2   },
  { id: "calendar",  label: "Calendario", icon: CalendarDays},
  { id: "profile",   label: "Perfil",     icon: UserCircle  },
];

export default function App() {
  const { user, loading, login, logout } = useAuth();
  const [activeTab, setActiveTab]        = useState("log");
  const [loggingIn, setLoggingIn]        = useState(false);

  // Pantalla de carga inicial
  if (loading) {
    return (
      <div className="auth-screen">
        <Loader size={32} className="spin" style={{ color: "var(--accent)" }} />
      </div>
    );
  }

  // Sin sesión → login
  if (!user) {
    return (
      <AuthGate
        loading={loggingIn}
        onLogin={async () => {
          setLoggingIn(true);
          try { await login(); } finally { setLoggingIn(false); }
        }}
      />
    );
  }

  const uid = user.uid;

  return (
    <AppShell
      user={user}
      uid={uid}
      logout={logout}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    />
  );
}

// Componente separado para poder usar useUserPrefs después de confirmar uid
function AppShell({ user, uid, logout, activeTab, setActiveTab }) {
  const { prefs } = useUserPrefs(uid);

  // Indicador de borrador activo en la pestaña Registrar
  const [hasDraft, setHasDraft] = useState(() => {
    try {
      const d = JSON.parse(localStorage.getItem("wl_draft") || "null");
      return !!(d?.routineId);
    } catch { return false; }
  });

  // Escuchar cambios en el draft (cuando se guarda o se limpia)
  useEffect(() => {
    const check = () => {
      try {
        const d = JSON.parse(localStorage.getItem("wl_draft") || "null");
        setHasDraft(!!(d?.routineId));
      } catch { setHasDraft(false); }
    };
    window.addEventListener("storage", check);
    // Poll cada 2s como fallback (storage event no dispara en la misma pestaña)
    const interval = setInterval(check, 2000);
    return () => { window.removeEventListener("storage", check); clearInterval(interval); };
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <img src="/header-logo.png" alt="logo" className="header-logo-img" />
          <span className="header-title">Building</span>
        </div>
        <div className="header-right">
          <RestTimer />
          {/* Avatar clickeable → va a perfil */}
          {user.photoURL && (
            <button
              className="avatar-btn"
              onClick={() => setActiveTab("profile")}
              title="Mi perfil"
            >
              <img
                src={user.photoURL}
                alt="avatar"
                className="user-avatar"
                referrerPolicy="no-referrer"
              />
            </button>
          )}
        </div>
      </header>

      <main className="app-main">
        {activeTab === "log"       && <WorkoutLogger   uid={uid} showRIR={prefs.showRIR} showSetType={prefs.showSetType} autoTimer={prefs.autoTimer} />}
        {activeTab === "routines"  && <RoutineManager  uid={uid} />}
        {activeTab === "exercises" && <ExerciseManager uid={uid} />}
        {activeTab === "progress"  && <ProgressChart   uid={uid} />}
        {activeTab === "calendar"  && <CalendarView    uid={uid} />}
        {activeTab === "profile"   && (
          <ProfileSettings user={user} uid={uid} onLogout={logout} />
        )}
      </main>

      <nav className="bottom-nav">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${activeTab === id ? "active" : ""}`}
            onClick={() => setActiveTab(id)}
          >
            <div className="nav-icon-wrap">
              <Icon size={20} />
              {id === "log" && hasDraft && <span className="nav-draft-dot" />}
            </div>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
