import { PropsWithChildren, useEffect } from "react";
import { useThemeStore } from "../state/theme";
import { useAuthStore } from "../state/auth";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

export function AppShell({ children }: PropsWithChildren) {
  const initTheme = useThemeStore((s) => s.init);
  const theme = useThemeStore((s) => s.theme);
  const toggle = useThemeStore((s) => s.toggle);
  const initAuth = useAuthStore((s) => s.init);
  const signOut = useAuthStore((s) => s.signOut);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const projectMatch = location.pathname.match(/^\/project\/([^/]+)/);
  const projectId = projectMatch?.[1];

  useEffect(() => {
    initTheme();
    void initAuth();
  }, [initTheme, initAuth]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/90 bg-slate-50/90 px-6 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-4">
          <button className="text-2xl font-semibold tracking-tight" onClick={() => navigate("/recent-projects")}>BrainCanvas</button>
          <nav className="hidden items-center gap-1 md:flex">
            <NavLink className={({ isActive }) => `rounded-lg px-4 py-2 text-base ${isActive ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 dark:text-slate-300"}`} to="/recent-projects">Recent Projects</NavLink>
            {projectId ? <NavLink className={({ isActive }) => `rounded-lg px-4 py-2 text-base ${isActive ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 dark:text-slate-300"}`} to={`/project/${projectId}/canvas`}>Canvas</NavLink> : null}
            {projectId ? <NavLink className={({ isActive }) => `rounded-lg px-4 py-2 text-base ${isActive ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 dark:text-slate-300"}`} to={`/project/${projectId}/graph-mode`}>Graph Mode</NavLink> : null}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <button className="rounded-lg border border-slate-300 px-4 py-2 text-base dark:border-slate-700" onClick={toggle}>{theme === "light" ? "Dark" : "Light"}</button>
          {user ? <button className="rounded-lg border border-slate-300 px-4 py-2 text-base dark:border-slate-700" onClick={() => void signOut()}>Logout</button> : null}
        </div>
      </header>
      {children}
    </div>
  );
}
