import { create } from "zustand";
import { api } from "../lib/api";

export type IdeaNode = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  color: string;
  tags: string[];
  category: string | null;
  priority: string | null;
  x: number;
  y: number;
  collapsed: boolean;
};

export type Connection = {
  id: string;
  from_node_id: string;
  to_node_id: string;
  relation_type: "one-way" | "bidirectional";
};

type GraphState = {
  nodes: IdeaNode[];
  connections: Connection[];
  load: (projectId: string) => Promise<void>;
  createNode: (payload: any) => Promise<void>;
  patchNode: (id: string, payload: any) => Promise<void>;
  removeNode: (id: string) => Promise<void>;
  createConnection: (payload: any) => Promise<void>;
  removeConnection: (id: string) => Promise<void>;
  setNodes: (nodes: IdeaNode[]) => void;
  setConnections: (edges: Connection[]) => void;
};

export const useGraphStore = create<GraphState>((set) => ({
  nodes: [],
  connections: [],
  load: async (projectId) => {
    const [nodes, edges] = await Promise.all([
      api.get(`/nodes?projectId=${projectId}`),
      api.get(`/connections?projectId=${projectId}`)
    ]);
    set({ nodes: nodes.data, connections: edges.data });
  },
  createNode: async (payload) => {
    const res = await api.post("/nodes", payload);
    set((s) => ({ nodes: [...s.nodes, res.data] }));
  },
  patchNode: async (id, payload) => {
    const res = await api.patch(`/nodes/${id}`, payload);
    set((s) => ({ nodes: s.nodes.map((n) => (n.id === id ? res.data : n)) }));
  },
  removeNode: async (id) => {
    await api.delete(`/nodes/${id}`);
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      connections: s.connections.filter((e) => e.from_node_id !== id && e.to_node_id !== id)
    }));
  },
  createConnection: async (payload) => {
    const res = await api.post("/connections", payload);
    set((s) => ({ connections: [...s.connections, res.data] }));
  },
  removeConnection: async (id) => {
    await api.delete(`/connections/${id}`);
    set((s) => ({ connections: s.connections.filter((e) => e.id !== id) }));
  },
  setNodes: (nodes) => set({ nodes }),
  setConnections: (connections) => set({ connections })
}));
