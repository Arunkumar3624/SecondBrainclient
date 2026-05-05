import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { AxiosError } from "axios";

type Project = { id: string; name: string; updated_at: string };

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    try {
      const res = await api.get("/projects");
      setProjects(res.data);
      setError("");
    } catch (e) {
      const err = e as AxiosError<{ error?: string }>;
      setError(err.response?.data?.error ?? err.message ?? "Failed to load projects.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(
    () =>
      projects
        .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()),
    [projects, query]
  );

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Your Brain Spaces</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Create projects and map ideas visually.</p>
          </div>
          <div className="rounded-full border border-slate-300 px-3 py-1 text-xs dark:border-slate-700">{filtered.length} projects</div>
        </div>
        <div className="mb-4 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
          <input className="rounded-xl border border-slate-300 p-3 bg-transparent dark:border-slate-700" placeholder="Search project" value={query} onChange={(e) => setQuery(e.target.value)} />
          <input className="rounded-xl border border-slate-300 p-3 bg-transparent dark:border-slate-700" placeholder="New project name" value={name} onChange={(e) => setName(e.target.value)} />
        <button
          className="rounded-xl bg-slate-900 px-4 text-white disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
          disabled={busy}
          onClick={async () => {
            if (!name.trim()) return;
            setBusy(true);
            try {
              await api.post("/projects", { name });
              setName("");
              setError("");
              await load();
            } catch (e) {
              const err = e as AxiosError<{ error?: string }>;
              setError(err.response?.data?.error ?? err.message ?? "Failed to create project.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Creating..." : "Create"}
        </button>
        </div>
        {error ? <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">{error}</div> : null}
      </section>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {filtered.length === 0 ? (
          <article className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No projects yet. Create your first brain space.
          </article>
        ) : null}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {filtered.map((p) => (
          <article key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-semibold">{p.name}</h3>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Updated {new Date(p.updated_at).toLocaleString()}</p>
            <div className="flex gap-2">
              <button className="rounded-lg border border-slate-300 px-3 py-1 text-sm dark:border-slate-700" onClick={() => navigate(`/project/${p.id}/canvas`)}>Open</button>
              <button
                className="rounded-lg border border-slate-300 px-3 py-1 text-sm dark:border-slate-700"
                onClick={async () => {
                  try {
                    await api.delete(`/projects/${p.id}`);
                    setError("");
                    await load();
                  } catch (e) {
                    const err = e as AxiosError<{ error?: string }>;
                    setError(err.response?.data?.error ?? err.message ?? "Failed to delete project.");
                  }
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
