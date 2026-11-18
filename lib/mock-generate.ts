import type { GenerateResponse, ProjectFiles } from "@/lib/types";

function cssShell(extra = "") {
  return `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  font-family: "Segoe UI", system-ui, sans-serif;
  background:
    radial-gradient(1200px 600px at 10% -10%, #c8f5ea 0%, transparent 55%),
    radial-gradient(900px 500px at 100% 0%, #dcecff 0%, transparent 50%),
    linear-gradient(180deg, #f3faf8 0%, #eef2f1 100%);
  color: #12312e;
}
button, input, textarea {
  font: inherit;
}
${extra}`;
}

function todoApp(): ProjectFiles {
  return {
    "/App.js": `import { useState } from "react";

export default function App() {
  const [items, setItems] = useState([
    { id: 1, text: "Sketch the first screen", done: true },
    { id: 2, text: "Ship a working preview", done: false },
  ]);
  const [draft, setDraft] = useState("");

  function addItem(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setItems((prev) => [...prev, { id: Date.now(), text, done: false }]);
    setDraft("");
  }

  function toggle(id) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  }

  const remaining = items.filter((item) => !item.done).length;

  return (
    <main className="page">
      <header>
        <p className="eyebrow">Focus list</p>
        <h1>Today</h1>
        <p className="sub">{remaining} open task{remaining === 1 ? "" : "s"}</p>
      </header>
      <form onSubmit={addItem} className="row">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task"
          aria-label="New task"
        />
        <button type="submit">Add</button>
      </form>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <label className={item.done ? "done" : ""}>
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggle(item.id)}
              />
              <span>{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    "/styles.css": cssShell(`
.page { max-width: 28rem; margin: 0 auto; padding: 3rem 1.25rem; }
.eyebrow { margin: 0; text-transform: uppercase; letter-spacing: 0.14em; font-size: 0.72rem; color: #0f766e; }
h1 { margin: 0.4rem 0 0.25rem; font-size: 2.4rem; }
.sub { margin: 0 0 1.5rem; color: #4b6662; }
.row { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; }
input[type="text"], .row input {
  flex: 1; border: 1px solid #b7d0cb; border-radius: 0.75rem; padding: 0.75rem 0.9rem; background: #fff;
}
button {
  border: 0; border-radius: 0.75rem; padding: 0.75rem 1rem; background: #0f766e; color: #fff; cursor: pointer;
}
ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
li label { display: flex; gap: 0.7rem; align-items: center; padding: 0.85rem 1rem; border-radius: 0.9rem; background: rgba(255,255,255,0.8); border: 1px solid #d5e5e1; }
.done span { text-decoration: line-through; color: #6b8580; }
`),
  };
}

function weatherApp(): ProjectFiles {
  return {
    "/App.js": `import { useState } from "react";

const cities = [
  { name: "Lisbon", temp: 22, condition: "Sun with a soft breeze", hi: 24, lo: 17 },
  { name: "Oslo", temp: 8, condition: "Cool and clear", hi: 10, lo: 3 },
  { name: "Tokyo", temp: 18, condition: "Light clouds", hi: 20, lo: 14 },
];

export default function App() {
  const [index, setIndex] = useState(0);
  const city = cities[index];

  return (
    <main className="page">
      <div className="card">
        <p className="eyebrow">Local forecast</p>
        <h1>{city.name}</h1>
        <p className="temp">{city.temp}°</p>
        <p className="condition">{city.condition}</p>
        <p className="range">H {city.hi}° · L {city.lo}°</p>
        <div className="tabs">
          {cities.map((item, i) => (
            <button
              key={item.name}
              className={i === index ? "active" : ""}
              onClick={() => setIndex(i)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
`,
    "/styles.css": cssShell(`
.page { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; }
.card {
  width: min(100%, 24rem); padding: 2rem; border-radius: 1.5rem;
  background: linear-gradient(160deg, rgba(255,255,255,0.92), rgba(232,246,243,0.9));
  border: 1px solid #cfe3df; box-shadow: 0 18px 50px rgba(18, 49, 46, 0.08);
}
.eyebrow { margin: 0; text-transform: uppercase; letter-spacing: 0.14em; font-size: 0.72rem; color: #0f766e; }
h1 { margin: 0.5rem 0 0; font-size: 1.8rem; }
.temp { margin: 0.4rem 0; font-size: 4.5rem; line-height: 1; font-weight: 650; }
.condition, .range { margin: 0; color: #4b6662; }
.range { margin-top: 0.35rem; }
.tabs { display: flex; gap: 0.4rem; margin-top: 1.5rem; }
.tabs button {
  flex: 1; border: 1px solid #bfd7d2; background: #fff; border-radius: 999px; padding: 0.55rem 0.4rem; cursor: pointer;
}
.tabs button.active { background: #0f766e; color: #fff; border-color: #0f766e; }
`),
  };
}

function portfolioApp(prompt: string): ProjectFiles {
  const titleMatch = prompt.match(/for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  const name = titleMatch?.[1] ?? "Maya Chen";
  return {
    "/App.js": `export default function App() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Product designer</p>
        <h1>${name}</h1>
        <p className="lede">
          I design calm interfaces for tools people open every day — clear hierarchy,
          honest motion, and room to breathe.
        </p>
        <a className="cta" href="#work">View selected work</a>
      </section>
      <section id="work" className="work">
        <article>
          <h2>Northwind Ops</h2>
          <p>Rebuilt a logistics console around exception-first workflows.</p>
        </article>
        <article>
          <h2>Harbor Notes</h2>
          <p>A writing app that keeps focus mode one tap away.</p>
        </article>
        <article>
          <h2>Field Guide</h2>
          <p>Mobile research toolkit for on-site interviews.</p>
        </article>
      </section>
    </main>
  );
}
`,
    "/styles.css": cssShell(`
.page { max-width: 56rem; margin: 0 auto; padding: 3.5rem 1.5rem 4rem; }
.hero { max-width: 36rem; margin-bottom: 3rem; }
.eyebrow { margin: 0; text-transform: uppercase; letter-spacing: 0.14em; font-size: 0.72rem; color: #0f766e; }
h1 { margin: 0.55rem 0 0.8rem; font-size: clamp(2.4rem, 6vw, 3.6rem); line-height: 1.05; }
.lede { margin: 0 0 1.4rem; font-size: 1.1rem; line-height: 1.6; color: #3d5551; }
.cta {
  display: inline-flex; text-decoration: none; color: #fff; background: #0f766e;
  padding: 0.8rem 1.1rem; border-radius: 999px;
}
.work { display: grid; gap: 0.9rem; }
article {
  padding: 1.2rem 1.3rem; border-radius: 1rem; background: rgba(255,255,255,0.75);
  border: 1px solid #d5e5e1;
}
h2 { margin: 0 0 0.35rem; font-size: 1.15rem; }
article p { margin: 0; color: #4b6662; line-height: 1.5; }
`),
  };
}

function calculatorApp(): ProjectFiles {
  return {
    "/App.js": `import { useState } from "react";

export default function App() {
  const [display, setDisplay] = useState("0");
  const [left, setLeft] = useState(null);
  const [op, setOp] = useState(null);
  const [fresh, setFresh] = useState(true);

  function inputDigit(digit) {
    setDisplay((prev) => (fresh || prev === "0" ? digit : prev + digit));
    setFresh(false);
  }

  function chooseOp(next) {
    setLeft(parseFloat(display));
    setOp(next);
    setFresh(true);
  }

  function equals() {
    if (left === null || !op) return;
    const right = parseFloat(display);
    const result =
      op === "+" ? left + right :
      op === "-" ? left - right :
      op === "×" ? left * right :
      op === "÷" ? (right === 0 ? "Error" : left / right) :
      display;
    setDisplay(String(result));
    setLeft(null);
    setOp(null);
    setFresh(true);
  }

  function clearAll() {
    setDisplay("0");
    setLeft(null);
    setOp(null);
    setFresh(true);
  }

  const keys = ["7","8","9","÷","4","5","6","×","1","2","3","-","0",".","=","+"];

  return (
    <main className="page">
      <div className="calc">
        <div className="screen">{display}</div>
        <div className="grid">
          <button className="wide" onClick={clearAll}>Clear</button>
          {keys.map((key) => {
            const isOp = ["÷","×","-","+","="].includes(key);
            return (
              <button
                key={key}
                className={isOp ? "op" : ""}
                onClick={() => {
                  if (key === "=") equals();
                  else if (isOp) chooseOp(key);
                  else inputDigit(key);
                }}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
`,
    "/styles.css": cssShell(`
.page { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; }
.calc {
  width: min(100%, 20rem); padding: 1rem; border-radius: 1.25rem;
  background: #12312e; color: #f4fffb; box-shadow: 0 24px 60px rgba(18,49,46,0.25);
}
.screen {
  min-height: 4rem; display: flex; align-items: center; justify-content: flex-end;
  font-size: 2rem; padding: 0.5rem 0.75rem; margin-bottom: 0.75rem;
}
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.45rem; }
button {
  border: 0; border-radius: 0.8rem; padding: 0.9rem 0; background: #1f4742; color: inherit; cursor: pointer;
}
button.op { background: #0f766e; }
button.wide { grid-column: span 4; background: #2b5b55; }
`),
  };
}

function genericApp(prompt: string): ProjectFiles {
  const headline =
    prompt
      .replace(/^build\s+/i, "")
      .replace(/^create\s+/i, "")
      .replace(/^make\s+/i, "")
      .trim()
      .slice(0, 72) || "a focused little product";
  const safeHeadline = JSON.stringify(headline);

  return {
    "/App.js": `import { useState } from "react";

export default function App() {
  const [joined, setJoined] = useState(false);
  const headline = ${safeHeadline};

  return (
    <main className="page">
      <p className="eyebrow">Built with Spark</p>
      <h1>{headline}</h1>
      <p className="lede">
        A clean starter screen generated from your prompt. Use chat to refine layout,
        copy, or interactions.
      </p>
      <button onClick={() => setJoined(true)}>
        {joined ? "You're on the list" : "Get early access"}
      </button>
      {joined && <p className="note">Thanks — we'll ping you when the next build ships.</p>}
    </main>
  );
}
`,
    "/styles.css": cssShell(`
.page { max-width: 40rem; margin: 0 auto; padding: 4rem 1.5rem; }
.eyebrow { margin: 0; text-transform: uppercase; letter-spacing: 0.14em; font-size: 0.72rem; color: #0f766e; }
h1 {
  margin: 0.6rem 0 1rem; font-size: clamp(2.2rem, 5vw, 3.3rem); line-height: 1.08;
  text-transform: capitalize;
}
.lede { margin: 0 0 1.5rem; font-size: 1.08rem; line-height: 1.65; color: #3d5551; }
button {
  border: 0; border-radius: 999px; padding: 0.85rem 1.2rem; background: #0f766e; color: #fff; cursor: pointer;
}
.note { margin-top: 1rem; color: #4b6662; }
`),
  };
}

function applyDarkMode(files: ProjectFiles): ProjectFiles {
  const css = files["/styles.css"] ?? "";
  if (css.includes("/* spark-dark */")) return files;
  return {
    ...files,
    "/styles.css": `${css}

/* spark-dark */
body {
  background: radial-gradient(1000px 500px at 0% 0%, #1a3f3a 0%, transparent 55%), #0c1b19 !important;
  color: #e7f7f3 !important;
}
.page, .card, .shell, article, li label {
  color: inherit;
}
.card, article, li label {
  background: rgba(18, 40, 37, 0.85) !important;
  border-color: #2c524c !important;
}
h1, h2, .temp { color: #f3fffb !important; }
.lede, .sub, .condition, .range, article p, p { color: #b7d0cb !important; }
`,
  };
}

function applyAccent(files: ProjectFiles): ProjectFiles {
  const css = files["/styles.css"] ?? "";
  return {
    ...files,
    "/styles.css": `${css}

/* spark-accent */
button, .cta, .tabs button.active {
  background: #c2410c !important;
  border-color: #c2410c !important;
}
.eyebrow { color: #ea580c !important; }
`,
  };
}

export function mockGenerate(
  prompt: string,
  currentFiles: ProjectFiles
): GenerateResponse {
  const text = prompt.toLowerCase();
  const hasExisting = Boolean(currentFiles["/App.js"]);

  if (hasExisting && (text.includes("dark") || text.includes("night"))) {
    return {
      files: applyDarkMode(currentFiles),
      assistantMessage:
        "Switched the preview to a darker palette while keeping your layout intact.",
      mode: "mock",
    };
  }

  if (
    hasExisting &&
    (text.includes("accent") ||
      text.includes("orange") ||
      text.includes("warmer") ||
      text.includes("color"))
  ) {
    return {
      files: applyAccent(currentFiles),
      assistantMessage: "Updated the accent color across buttons and highlights.",
      mode: "mock",
    };
  }

  if (
    text.includes("todo") ||
    text.includes("task") ||
    text.includes("checklist")
  ) {
    return {
      files: todoApp(),
      assistantMessage:
        "Built a clean todo list with add, complete, and remaining-count UI.",
      mode: "mock",
    };
  }

  if (text.includes("weather") || text.includes("forecast")) {
    return {
      files: weatherApp(),
      assistantMessage:
        "Generated a weather preview with city tabs and temperature details.",
      mode: "mock",
    };
  }

  if (
    text.includes("portfolio") ||
    text.includes("personal site") ||
    text.includes("resume")
  ) {
    return {
      files: portfolioApp(prompt),
      assistantMessage:
        "Created a portfolio landing page with a hero and selected work section.",
      mode: "mock",
    };
  }

  if (text.includes("calculator") || text.includes("calc")) {
    return {
      files: calculatorApp(),
      assistantMessage: "Shipped a compact calculator with basic arithmetic.",
      mode: "mock",
    };
  }

  return {
    files: genericApp(prompt),
    assistantMessage:
      "Generated a starter screen from your prompt. Ask for layout, color, or interaction changes next.",
    mode: "mock",
  };
}
