import React, { useCallback, useMemo, useRef, useState, useEffect } from "react";
import ReactFlow, { Background, Controls, MiniMap, ReactFlowProvider } from "reactflow";
import "reactflow/dist/style.css";
import "./App.css";

function isPrimitive(val) {
  return val === null || ["string", "number", "boolean"].includes(typeof val);
}

// 🔧 Build tree nodes + edges recursively
function buildTree(json, opts = {}) {
  const nodes = [];
  const edges = [];
  const spacingX = opts.nodeSpacingX || 180;
  const spacingY = opts.nodeSpacingY || 100;
  let xIndex = 0;

  function walk(value, key, path, depth, parentId = null) {
    const id = path;
    const nodeType = isPrimitive(value)
      ? "primitive"
      : Array.isArray(value)
      ? "array"
      : "object";

    const x = xIndex * spacingX;
    const y = depth * spacingY;

    let label = "";
    if (nodeType === "object") label = key === undefined ? "root (object)" : `${key} {}`;
    else if (nodeType === "array") label = `${key || "array"} [ ]`;
    else {
      const v = typeof value === "string" ? `"${value}"` : String(value);
      label = key === undefined ? `${v}` : `${key}: ${v}`;
    }

    nodes.push({
      id,
      position: { x, y },
      data: { label, path, value, type: nodeType },
      style: {
        padding: 8,
        borderRadius: 6,
        minWidth: 120,
        color: "#fff",
        background:
          nodeType === "object"
            ? "#6366f1"
            : nodeType === "array"
            ? "#16a34a"
            : "#f59e0b",
      },
      sourcePosition: "bottom",
      targetPosition: "top",
    });

    if (parentId) edges.push({ id: `${parentId}_${id}`, source: parentId, target: id });

    if (nodeType === "object") {
      for (const [k, v] of Object.entries(value)) {
        xIndex += 1;
        walk(v, k, `${path}.${k}`, depth + 1, id);
      }
    } else if (nodeType === "array") {
      for (let i = 0; i < value.length; i++) {
        xIndex += 1;
        walk(value[i], String(i), `${path}[${i}]`, depth + 1, id);
      }
    }
  }

  walk(json, undefined, "$", 0, null);
  nodes.forEach((n, i) => (n.position.x = i * spacingX));
  return { nodes, edges };
}

function App() {
  const [jsonText, setJsonText] = useState(`{
  "user": {
    "id": 123,
    "name": "Satyam",
    "address": { "city": "Pune", "zip": 411057 }
  },
  "items": [
    { "name": "Pen", "price": 10 },
    { "name": "Book", "price": 150 }
  ],
  "active": true
}`);
  const [error, setError] = useState("");
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [instance, setInstance] = useState(null);
  const [message, setMessage] = useState("");
  const [dark, setDark] = useState(false);
  const [highlightId, setHighlightId] = useState(null);
  const searchRef = useRef();

  // Generate Tree
  const generate = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const { nodes: n, edges: e } = buildTree(parsed);
      setNodes(n);
      setEdges(e);
      setError("");
      setTimeout(() => instance?.fitView({ padding: 0.2 }), 100);
    } catch (e) {
      setError(e.message);
      setNodes([]);
      setEdges([]);
    }
  };

  // Search Function
  const doSearch = () => {
    const q = searchRef.current.value.trim();
    if (!q) return setMessage("Enter JSON path like $.user.name");
    const match = nodes.find((n) => n.data.path === q);
    if (!match) {
      setMessage("No match found ❌");
      setHighlightId(null);
    } else {
      setMessage("Match found ✅");
      setHighlightId(match.id);
      instance?.setCenter(match.position.x, match.position.y, { duration: 400 });
    }
  };

  // Copy JSON path on node click
  const onNodeClick = (_, node) => {
    navigator.clipboard.writeText(node.data.path);
    setMessage(`Copied path: ${node.data.path}`);
  };

  // Highlight matched node
  const shownNodes = useMemo(
    () =>
      nodes.map((n) =>
        n.id === highlightId
          ? {
              ...n,
              style: {
                ...n.style,
                border: "3px solid #ff0044",
                boxShadow: "0 0 10px #ff0044",
              },
            }
          : n
      ),
    [nodes, highlightId]
  );

  // Toggle dark mode
  useEffect(() => {
    document.body.style.background = dark ? "#0f172a" : "#f8fafc";
    document.body.style.color = dark ? "#e2e8f0" : "#111827";
  }, [dark]);

  return (
    <div className="container">
      {/* Left Side - Input */}
      <aside className={dark ? "dark" : "light"}>
        <h2>🧩 JSON Tree Visualizer</h2>
        <textarea
          className={dark ? "dark" : "light"}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
        />
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <div style={{ marginTop: 10 }}>
          <button onClick={generate}>Generate Tree</button>
          <button onClick={() => setDark(!dark)} className="secondary">
            {dark ? "Light Mode" : "Dark Mode"}
          </button>
        </div>

        <hr style={{ margin: "15px 0" }} />

        <div className="search-section">
          <input
            ref={searchRef}
            placeholder="Search path e.g. $.user.name"
          />
          <button onClick={doSearch} className="success">Search</button>
        </div>

        <p className="message">{message}</p>
      </aside>

      {/* Right Side - Visualization */}
      <main className={dark ? "dark" : "light"}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={shownNodes}
            edges={edges}
            onInit={setInstance}
            fitView
            onNodeClick={onNodeClick}
            style={{ width: "100%", height: "100%" }}
          >
            <Background gap={16} />
            <Controls />
            <MiniMap
              nodeStrokeColor={(n) =>
                n.data.type === "object"
                  ? "#6366f1"
                  : n.data.type === "array"
                  ? "#16a34a"
                  : "#f59e0b"
              }
            />
          </ReactFlow>
        </ReactFlowProvider>
      </main>
    </div>
  );
}

export default App;
