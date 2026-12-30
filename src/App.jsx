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
import { GuestImport }       from "./components/GuestImport";
import { ErrorBoundary }     from "./components/ErrorBoundary";
import { ErrorToast }        from "./components/ErrorToast";
import { hasGuestContent, watchGuestData } from "./data/guestStore";
import { loadDraft }         from "./data/draft";
import { notifyError }       from "./data/sync";
import { useState, useEffect } from "react";
import {
  PlusCircle, BarChart2,
  ListChecks, Layers, Loader,
  CalendarDays, UserCircle,
} from "lucide-react";

// Perfil removido de la nav — vive en el header
const TABS = [
  { id: "log",       label: "Registrar",  icon: PlusCircle  },
  { id: "routines",  label: "Rutinas",    icon: Layers      },
  { id: "exercises", label: "Ejercicios", icon: ListChecks  },
  { id: "progress",  label: "Progreso",   icon: BarChart2   },
  { id: "calendar",  label: "Calendario", icon: CalendarDays},
];

// Recuerda que el usuario eligió dejar los datos de invitado en el dispositivo
const IMPORT_SKIPPED_KEY = "guest_import_skipped";

// Cerrar la ventana de Google no es un error: no avisamos
const LOGIN_CANCELLED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];
const LOGIN_ERRORS = {
  "auth/popup-blocked":          "El navegador bloqueó la ventana de Google. Permitila y probá de nuevo.",
  "auth/network-request-failed": "No hay conexión. Revisá tu señal y probá de nuevo.",
};

export default function App() {
  return (
    <>
      <ErrorBoundary><Screens /></ErrorBoundary>
      <ErrorToast />
    </>
  );
}

function Screens() {
  const { user, loading, login, logout, enterAsGuest } = useAuth();
  const [activeTab, setActiveTab]        = useState("log");
  const [loggingIn, setLoggingIn]        = useState(false);
  const [importSkipped, setImportSkipped] = useState(() => localStorage.getItem(IMPORT_SKIPPED_KEY) === "true");
  const [guestContent, setGuestContent]   = useState(hasGuestContent);

  // Al terminar de pasar los datos se vacían, y con eso se cierra la pantalla de GuestImport
  useEffect(() => watchGuestData(() => setGuestContent(hasGuestContent())), []);

  const handleLogin = async () => {
    setLoggingIn(true);
    try {
      await login();
    } catch (err) {
      if (!LOGIN_CANCELLED.includes(err.code)) {
        console.error("Falló el inicio de sesión:", err);
        notifyError(LOGIN_ERRORS[err.code] ?? "No se pudo iniciar sesión con Google. Probá de nuevo.");
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const markImportSkipped = (skipped) => {
    if (skipped) localStorage.setItem(IMPORT_SKIPPED_KEY, "true");
    else         localStorage.removeItem(IMPORT_SKIPPED_KEY);
    setImportSkipped(skipped);
  };

  if (loading) {
    return (
      <div className="auth-screen">
        <Loader size={32} className="spin" style={{ color: "var(--accent)" }} />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        loading={loggingIn}
        onLogin={handleLogin}
        onSkip={() => { markImportSkipped(false); setActiveTab("log"); enterAsGuest(); }}
      />
    );
  }

  // Antes de montar la app: así nada escribe en la cuenta mientras se pasan los datos
  if (!user.isGuest && !importSkipped && guestContent) {
    return (
      <GuestImport
        uid={user.uid}
        email={user.email}
        onSkip={() => markImportSkipped(true)}
      />
    );
  }

  return (
    <AppShell
      key={user.uid}
      user={user}
      uid={user.uid}
      login={handleLogin}
      loggingIn={loggingIn}
      logout={logout}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    />
  );
}

function AppShell({ user, uid, login, loggingIn, logout, activeTab, setActiveTab }) {
  const { prefs } = useUserPrefs(uid);

  const [hasDraft, setHasDraft] = useState(() => !!loadDraft(uid)?.routineId);

  useEffect(() => {
    const check = () => setHasDraft(!!loadDraft(uid)?.routineId);
    window.addEventListener("storage", check);
    const interval = setInterval(check, 2000);
    return () => { window.removeEventListener("storage", check); clearInterval(interval); };
  }, [uid]);

  return (
    <div className="app-shell">
      <header className="app-header">

        {/* Logo + título */}
        <div className="header-inner">
          <img src="/header-logo.png" alt="logo" className="header-logo-img" />
          <span className="header-title">Building</span>
        </div>

        {/* Timer + botón perfil */}
        <div className="header-right">
          <RestTimer />

          <button
            className={`profile-header-btn ${activeTab === "profile" ? "profile-header-btn-active" : ""}`}
            onClick={() => setActiveTab("profile")}
            title="Mi perfil"
          >
            {user.photoURL
              ? <img src={user.photoURL} alt="avatar" className="user-avatar" referrerPolicy="no-referrer" />
              : <UserCircle size={22} />
            }
            <span className="profile-header-label">Perfil</span>
          </button>
        </div>
      </header>

      <main className="app-main">
        <ErrorBoundary key={activeTab}>
          {activeTab === "log"       && <WorkoutLogger   uid={uid} showRIR={prefs.showRIR} showSetType={prefs.showSetType} autoTimer={prefs.autoTimer} />}
          {activeTab === "routines"  && <RoutineManager  uid={uid} />}
          {activeTab === "exercises" && <ExerciseManager uid={uid} />}
          {activeTab === "progress"  && <ProgressChart   uid={uid} />}
          {activeTab === "calendar"  && <CalendarView    uid={uid} />}
          {activeTab === "profile"   && <ProfileSettings user={user} uid={uid} onLogin={login} loggingIn={loggingIn} onLogout={logout} />}
        </ErrorBoundary>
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
