import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Background,
  ConnectionLineType,
  Connection,
  Controls,
  Edge,
  Handle,
  MarkerType,
  Node,
  OnConnect,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow
} from "@xyflow/react";
import type { AxiosError } from "axios";
import { COLOR_PALETTE } from "../lib/config";
import { useGraphStore } from "../state/graph";
import { supabase } from "../lib/supabase";

function CompactNode({ data }: { data: { label: string } }) {
  return (
    <div className="relative">
      <Handle
        type="target"
        position={Position.Right}
        id="center"
        style={{
          top: "50%",
          right: 0,
          transform: "translate(50%, -50%)",
          width: 8,
          height: 8,
          borderRadius: 999,
          border: "1px solid #cbd5e1",
          background: "#ffffff"
        }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="center"
        style={{
          top: "50%",
          right: 0,
          transform: "translate(50%, -50%)",
          width: 8,
          height: 8,
          borderRadius: 999,
          border: "1px solid #cbd5e1",
          background: "#ffffff"
        }}
      />
      <div>{data.label}</div>
    </div>
  );
}

function CanvasInner() {
  const { id: projectId = "" } = useParams();
  const { nodes, connections, load, patchNode, createNode, createConnection, removeConnection, removeNode, setNodes } = useGraphStore();
  const { fitView } = useReactFlow();
  const [open, setOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [toolMode, setToolMode] = useState<"drag" | "connect-one-way" | "connect-bidirectional" | "disconnect">("drag");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [pendingSourceNodeId, setPendingSourceNodeId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveOk, setSaveOk] = useState("");
  const [connectError, setConnectError] = useState("");
  const [panelOpen, setPanelOpen] = useState(true);
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const panelVisible = Boolean(panelOpen && selectedNode);
  const [editor, setEditor] = useState({ title: "", description: "", tags: "", category: "", priority: "", color: COLOR_PALETTE[10], collapsed: false });
  const [form, setForm] = useState({ title: "", description: "", tags: "", category: "", priority: "", color: COLOR_PALETTE[10] });

  useEffect(() => {
    if (!projectId) return;
    void load(projectId);
    const ch = supabase
      .channel(`project-${projectId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "nodes", filter: `project_id=eq.${projectId}` }, () => void load(projectId))
      .on("postgres_changes", { event: "*", schema: "public", table: "connections", filter: `project_id=eq.${projectId}` }, () => void load(projectId))
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [projectId, load]);

  useEffect(() => {
    if (!nodes.length) return;
    const t = setTimeout(() => void fitView({ padding: 0.28, duration: 380 }), 50);
    return () => clearTimeout(t);
  }, [nodes.length, fitView]);

  useEffect(() => {
    if (!selectedNode) return;
    setEditor({
      title: selectedNode.title ?? "",
      description: selectedNode.description ?? "",
      tags: (selectedNode.tags ?? []).join(", "),
      category: selectedNode.category ?? "",
      priority: selectedNode.priority ?? "",
      color: selectedNode.color ?? COLOR_PALETTE[10],
      collapsed: selectedNode.collapsed ?? false
    });
  }, [selectedNode]);

  const visibleNodes = useMemo(
    () =>
      nodes.filter((n) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return n.title.toLowerCase().includes(q) || (n.description ?? "").toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q));
      }),
    [nodes, query]
  );

  const flowNodes = useMemo<Node[]>(
    () =>
      visibleNodes.map((n) => ({
        id: n.id,
        type: "compact",
        position: { x: n.x, y: n.y },
        data: { label: n.collapsed ? n.title : `${n.title}${n.description ? `\n${n.description}` : ""}` },
        style: {
          background: n.color,
          borderRadius: 999,
          color: "#fff",
          border: pendingSourceNodeId === n.id ? "2px solid #0f172a" : "1px solid rgba(255,255,255,0.16)",
          minWidth: 88,
          maxWidth: 170,
          padding: "8px 14px",
          fontSize: "11px",
          fontWeight: 600,
          lineHeight: 1.35,
          textAlign: "center",
          whiteSpace: "pre-wrap",
          boxShadow: pendingSourceNodeId === n.id ? "0 0 0 3px rgba(15,23,42,0.25), 0 8px 18px rgba(0,0,0,0.20)" : "0 8px 18px rgba(0,0,0,0.20)"
        }
      })),
    [visibleNodes, pendingSourceNodeId]
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      connections.map((e) => ({
        id: e.id,
        type: "straight",
        source: e.from_node_id,
        target: e.to_node_id,
        markerEnd: e.relation_type === "one-way" ? { type: MarkerType.ArrowClosed } : undefined,
        markerStart: e.relation_type === "bidirectional" ? { type: MarkerType.ArrowClosed } : undefined,
        style: {
          stroke: e.relation_type === "bidirectional" ? "#0f172a" : "#334155",
          strokeWidth: e.relation_type === "bidirectional" ? 3.6 : 2.6
        },
        label: "•",
        labelStyle: { fill: "#0f172a", fontSize: 13, fontWeight: 700 },
        labelShowBg: true,
        labelBgStyle: { fill: "#ffffff", opacity: 0.95 },
        labelBgPadding: [2, 3],
        labelBgBorderRadius: 999,
        interactionWidth: 28
      })),
    [connections]
  );

  const onConnect: OnConnect = async (params: Connection) => {
    if (!params.source || !params.target) return;
    if (toolMode !== "connect-one-way" && toolMode !== "connect-bidirectional") return;
    await createConnection({
      projectId,
      fromNodeId: params.source,
      toNodeId: params.target,
      type: toolMode === "connect-bidirectional" ? "bidirectional" : "one-way"
    });
  };

  return (
    <main className="h-[calc(100vh-57px)] relative bg-slate-100">
      <div className="absolute left-1/2 top-5 z-10 w-[92%] max-w-2xl -translate-x-1/2">
        <input
          className="w-full rounded-full border border-slate-300 bg-white px-6 py-3 text-base text-slate-900 outline-none placeholder:text-slate-500"
          placeholder="Search connections, tags, or thoughts..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="absolute left-5 top-5 z-10 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700">
        {nodes.length} nodes · {connections.length} links
      </div>
      {connectError ? (
        <div className="absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
          {connectError}
        </div>
      ) : null}

      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={{ compact: CompactNode }}
        connectionLineType={ConnectionLineType.Straight}
        panOnDrag
        nodesDraggable={toolMode === "drag"}
        nodesConnectable
        elementsSelectable
        onConnect={onConnect}
        onNodeClick={async (_, node) => {
          if (toolMode === "connect-one-way" || toolMode === "connect-bidirectional") {
            if (!pendingSourceNodeId) {
              setPendingSourceNodeId(node.id);
              setConnectError("");
              return;
            }
            if (pendingSourceNodeId === node.id) {
              setPendingSourceNodeId(null);
              return;
            }
            try {
              await createConnection({
                projectId,
                fromNodeId: pendingSourceNodeId,
                toNodeId: node.id,
                type: toolMode === "connect-bidirectional" ? "bidirectional" : "one-way"
              });
              setPendingSourceNodeId(null);
              setConnectError("");
            } catch (e: any) {
              setConnectError(e?.response?.data?.error ?? e?.message ?? "Failed to connect nodes.");
            }
            return;
          }
          if (selectedNodeId !== node.id) setSelectedNodeId(node.id);
          setPanelOpen(true);
        }}
        onPaneClick={() => {}}
        onNodeDrag={(_, dragNode) =>
          setNodes(nodes.map((n) => (n.id === dragNode.id ? { ...n, x: dragNode.position.x, y: dragNode.position.y } : n)))
        }
        onNodeDragStop={(_, node) => void patchNode(node.id, { position: node.position })}
        onEdgeClick={async (_, edge) => {
          if (toolMode === "disconnect") await removeConnection(edge.id);
        }}
        fitView
      >
        <Controls />
        <Background color="#cbd5e1" gap={26} size={1} />
      </ReactFlow>

      {(toolMode === "connect-one-way" || toolMode === "connect-bidirectional") ? (
        <div className="absolute left-1/2 top-20 z-10 -translate-x-1/2 rounded-xl border border-blue-300 bg-blue-50 px-4 py-2 text-sm text-blue-900">
          {pendingSourceNodeId ? "Select target node to create connection." : "Select source node first."}
        </div>
      ) : null}

      <div
        className="absolute bottom-7 left-1/2 z-10 flex items-center gap-3 rounded-2xl border border-slate-300 bg-white p-3"
        style={{ transform: panelVisible ? "translateX(calc(-50% - 220px))" : "translateX(-50%)" }}
      >
        <button className={`rounded-xl border px-5 py-2.5 text-base ${toolMode === "drag" ? "border-indigo-400 bg-indigo-500 text-white" : "border-slate-300 text-slate-800"}`} onClick={() => { setToolMode("drag"); setPendingSourceNodeId(null); }}>Drag</button>
        <button className={`rounded-xl border px-5 py-2.5 text-base ${toolMode === "connect-one-way" ? "border-indigo-400 bg-indigo-500 text-white" : "border-slate-300 text-slate-800"}`} onClick={() => { setToolMode("connect-one-way"); setPendingSourceNodeId(null); }}>Connect -&gt;</button>
        <button className={`rounded-xl border px-5 py-2.5 text-base ${toolMode === "connect-bidirectional" ? "border-indigo-400 bg-indigo-500 text-white" : "border-slate-300 text-slate-800"}`} onClick={() => { setToolMode("connect-bidirectional"); setPendingSourceNodeId(null); }}>Connect &lt;-&gt;</button>
        <button className={`rounded-xl border px-5 py-2.5 text-base ${toolMode === "disconnect" ? "border-red-400 bg-red-500 text-white" : "border-slate-300 text-slate-800"}`} onClick={() => { setToolMode("disconnect"); setPendingSourceNodeId(null); }}>Disconnect</button>
        <button className="rounded-xl bg-white px-5 py-2.5 text-base text-slate-900" onClick={() => { setCreateError(""); setOpen(true); }}>New Idea</button>
      </div>

      {panelVisible ? (
        <aside className="hidden md:flex flex-col absolute right-4 top-16 z-20 h-[calc(100%-96px)] w-[430px] overflow-hidden rounded-[28px] border border-slate-300 bg-white p-4 text-slate-900 shadow-xl">
          <div className="flex h-full flex-col">
            <div className="mb-3 flex items-center justify-between rounded-2xl bg-slate-100 p-4">
              <h3 className="font-semibold">Node Inspector</h3>
              <button className="rounded border border-slate-300 px-2 py-1 text-xs" onClick={() => setPanelOpen(false)}>Close</button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              <input className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" placeholder="Title" value={editor.title} onChange={(e) => setEditor({ ...editor, title: e.target.value })} />
              <textarea className="min-h-28 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" placeholder="Description" value={editor.description} onChange={(e) => setEditor({ ...editor, description: e.target.value })} />
              <input className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm" placeholder="Tags (comma separated)" value={editor.tags} onChange={(e) => setEditor({ ...editor, tags: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="rounded-xl border border-slate-300 bg-white p-2 text-sm" placeholder="Category" value={editor.category} onChange={(e) => setEditor({ ...editor, category: e.target.value })} />
                <input className="rounded-xl border border-slate-300 bg-white p-2 text-sm" placeholder="Priority" value={editor.priority} onChange={(e) => setEditor({ ...editor, priority: e.target.value })} />
              </div>
              <div className="grid grid-cols-10 gap-1">
                {COLOR_PALETTE.map((c) => (
                  <button key={c} className={`h-5 w-5 rounded-full ${editor.color === c ? "ring-2 ring-slate-700" : ""}`} style={{ backgroundColor: c }} onClick={() => setEditor({ ...editor, color: c })} />
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={editor.collapsed} onChange={(e) => setEditor({ ...editor, collapsed: e.target.checked })} />
                Collapse node content
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  className="flex-1 rounded bg-indigo-500 px-3 py-2 text-sm text-white"
                  disabled={saving}
                  onClick={async () => {
                    if (!editor.title.trim()) {
                      setSaveError("Title is required.");
                      return;
                    }
                    setSaving(true);
                    setSaveError("");
                    setSaveOk("");
                    try {
                      if (!selectedNodeId) return;
                      await patchNode(selectedNodeId, {
                        title: editor.title.trim(),
                        description: editor.description,
                        tags: editor.tags.split(",").map((t) => t.trim()).filter(Boolean),
                        category: editor.category.trim() ? editor.category.trim() : null,
                        priority: editor.priority.trim() ? editor.priority.trim() : null,
                        color: editor.color,
                        collapsed: editor.collapsed
                      });
                      setSaveOk("Saved.");
                      setTimeout(() => setSaveOk(""), 1200);
                    } catch (e: any) {
                      setSaveError(e?.response?.data?.error ?? e?.message ?? "Failed to save node.");
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  {saving ? "Saving..." : "Save"}
                </button>
                <button className="rounded border border-red-400 px-3 py-2 text-sm text-red-500" onClick={async () => { if (!selectedNodeId) return; await removeNode(selectedNodeId); setSelectedNodeId(null); }}>Delete</button>
              </div>
              {saveError ? <p className="text-xs text-red-500">{saveError}</p> : null}
              {saveOk ? <p className="text-xs text-emerald-500">{saveOk}</p> : null}
            </div>
          </div>
        </aside>
      ) : null}

      {open ? (
        <div className="absolute inset-0 grid place-items-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-4">
            <h3 className="mb-3 font-semibold">Add Idea</h3>
            <div className="space-y-2">
              <input className="w-full rounded border p-2 bg-transparent" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <textarea className="w-full rounded border p-2 bg-transparent" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <input className="w-full rounded border p-2 bg-transparent" placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
              <input className="w-full rounded border p-2 bg-transparent" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              <input className="w-full rounded border p-2 bg-transparent" placeholder="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
              <div className="grid grid-cols-10 gap-2">
                {COLOR_PALETTE.map((c) => <button key={c} className="h-6 w-6 rounded" style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />)}
              </div>
              {createError ? <p className="text-sm text-red-500">{createError}</p> : null}
              <div className="flex justify-end gap-2">
                <button className="rounded border px-3 py-1" onClick={() => setOpen(false)}>Cancel</button>
                <button
                  className="rounded bg-slate-900 px-3 py-1 text-white disabled:opacity-60"
                  disabled={createBusy}
                  onClick={async () => {
                    if (!form.title.trim()) {
                      setCreateError("Title is required.");
                      return;
                    }
                    setCreateBusy(true);
                    setCreateError("");
                    try {
                      await createNode({
                        projectId,
                        title: form.title,
                        description: form.description,
                        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
                        category: form.category.trim() ? form.category.trim() : undefined,
                        priority: form.priority.trim() ? form.priority.trim() : undefined,
                        color: form.color,
                        position: { x: 280 + Math.random() * 80, y: 220 + Math.random() * 80 },
                        collapsed: false
                      });
                      setOpen(false);
                      setForm({ title: "", description: "", tags: "", category: "", priority: "", color: COLOR_PALETTE[10] });
                    } catch (e) {
                      const err = e as AxiosError<{ error?: string }>;
                      setCreateError(err.response?.data?.error ?? err.message ?? "Failed to create node.");
                    } finally {
                      setCreateBusy(false);
                    }
                  }}
                >
                  {createBusy ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export function CanvasPage() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
