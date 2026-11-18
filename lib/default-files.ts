import type { ProjectFiles } from "@/lib/types";

export const STARTER_FILES: ProjectFiles = {
  "/App.js": `export default function App() {
  return (
    <div className="shell">
      <p className="eyebrow">Spark preview</p>
      <h1>Your app will appear here</h1>
      <p>Describe what you want in the chat to generate a live React preview.</p>
    </div>
  );
}
`,
  "/styles.css": `* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  font-family: "Segoe UI", system-ui, sans-serif;
  background: radial-gradient(circle at top, #e8f6f3, #f4f7f6 55%, #eef1ef);
  color: #12312e;
}

.shell {
  max-width: 42rem;
  margin: 0 auto;
  padding: 4rem 1.5rem;
}

.eyebrow {
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-size: 0.75rem;
  color: #0f766e;
  margin: 0 0 0.75rem;
}

h1 {
  font-size: clamp(2rem, 4vw, 3rem);
  line-height: 1.1;
  margin: 0 0 1rem;
}

p {
  margin: 0;
  line-height: 1.6;
  color: #3d5551;
}
`,
};

export const FILE_ORDER = ["/App.js", "/styles.css"] as const;
