// src/components/ErrorBoundary.jsx
// Si una pantalla falla, muestra un mensaje en lugar de dejar toda la app en blanco
import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err) {
    console.error("Falló una pantalla:", err);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="crash-state">
        <h2 className="section-title">Algo falló en esta pantalla</h2>
        <p>Lo que ya guardaste no se perdió.</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>Recargar la app</button>
      </div>
    );
  }
}
