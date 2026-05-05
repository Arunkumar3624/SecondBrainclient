import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./ui/AppShell";
import { LoginPage } from "./ui/LoginPage";
import { ProjectsPage } from "./ui/ProjectsPage";
import { CanvasPage } from "./ui/CanvasPage";
import { GraphModePage } from "./ui/GraphModePage";
import "./styles.css";
import "@xyflow/react/dist/style.css";
import { useAuthStore } from "./state/auth";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  if (!initialized) return <main className="p-6 text-sm">Loading session...</main>;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Navigate to="/recent-projects" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recent-projects"
            element={
              <ProtectedRoute>
                <ProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:id/canvas"
            element={
              <ProtectedRoute>
                <CanvasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:id/graph-mode"
            element={
              <ProtectedRoute>
                <GraphModePage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
