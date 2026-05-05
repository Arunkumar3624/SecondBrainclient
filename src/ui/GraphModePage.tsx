import { useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGraphStore } from "../state/graph";

export function GraphModePage() {
  const { id: projectId = "" } = useParams();
  const navigate = useNavigate();
  const { nodes, connections, load } = useGraphStore();

  useEffect(() => {
    if (!projectId) return;
    void load(projectId);
  }, [projectId, load]);

  const degreeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of nodes) map.set(n.id, 0);
    for (const c of connections) {
      map.set(c.from_node_id, (map.get(c.from_node_id) ?? 0) + 1);
      map.set(c.to_node_id, (map.get(c.to_node_id) ?? 0) + 1);
    }
    return map;
  }, [nodes, connections]);

  const ranked = useMemo(
    () =>
      [...nodes].sort((a, b) => (degreeMap.get(b.id) ?? 0) - (degreeMap.get(a.id) ?? 0)),
    [nodes, degreeMap]
  );

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Graph Mode</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Node centrality and relationship overview.</p>
          </div>
          <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700" onClick={() => navigate(`/project/${projectId}/canvas`)}>Open Canvas</button>
        </div>
        <div className="mb-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"><p className="text-xs text-slate-500">Total Nodes</p><p className="text-2xl font-semibold">{nodes.length}</p></div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"><p className="text-xs text-slate-500">Total Connections</p><p className="text-2xl font-semibold">{connections.length}</p></div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"><p className="text-xs text-slate-500">Avg Degree</p><p className="text-2xl font-semibold">{nodes.length ? (connections.length * 2 / nodes.length).toFixed(1) : "0.0"}</p></div>
        </div>
        <div className="space-y-2">
          {ranked.map((n) => (
            <div key={n.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: n.color }} />
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-xs text-slate-500">{n.tags.join(", ") || "No tags"}</p>
                </div>
              </div>
              <p className="text-sm">Links: <span className="font-semibold">{degreeMap.get(n.id) ?? 0}</span></p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
