import {assist} from "./assistant.js";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  FileCode2,
  Plus,
  ScanLine,
  Network,
  ArrowRight,
  Check,
  ChevronRight,
  MessageSquare,
  LogOut,
  Download,
  Users,
  Sparkles,
  Search,
  FolderGit2,
  X,
  Trash2,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import "./style.css";
import {guestSession} from "./guest.js"
let guest
const api = async (path, data) => {
  if(guest&&path!=="me")return guest(path,data)
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Guardian": "1" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await r
    .json()
    .catch(() => ({ error: "Please wait before trying again." }));
  if(path==="me"&&result.guest)guest??=guestSession()
  if (!r.ok) throw Error(result.error);
  return result;
};
function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function Brand() {
  return (
    <strong className="brand">
      <ShieldCheck size={28} />
      CodeGuardian <small>AI</small>
    </strong>
  );
}
const label = (u) => (u?.startsWith("~") ? "Guest" : u);
function Import({ create }) {
  const [tab, T] = useState("Files");
  return (
    <>
      <h2>Import project</h2>
      <div className="tabs">
        {["Files", "GitHub", "Paste"].map((t) => (
          <button
            key={t}
            className={t === tab ? "active" : ""}
            onClick={() => T(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <form
        key={tab}
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.target.elements;
          if (tab === "GitHub") return create({ repo: f.repo.value });
          if (tab === "Paste")
            return create({
              name: f.title.value,
              files: [{ path: f.filename.value, code: f.code.value }],
            });
          create(null, [...f.files.files], f.title.value);
        }}
      >
        {tab === "GitHub" ? (
          <>
            <input name="repo" required placeholder="owner/repository" />
            <p>
              Public repositories only. Imports up to 20 matching files from the
              default branch.
            </p>
          </>
        ) : (
          <>
            <input required name="title" placeholder="Project name" />
            {tab === "Paste" ? (
              <>
                <input required name="filename" defaultValue="main.js" />
                <textarea
                  name="code"
                  required
                  rows="8"
                  placeholder="Paste JavaScript or TypeScript"
                />
              </>
            ) : (
              <>
                <input
                  type="file"
                  name="files"
                  multiple
                  accept=".js,.jsx,.ts,.tsx,.mjs,.cjs,.mts,.cts"
                />
                <p>
                  Up to 80 source files, 80 KB each and 1.5 MB total. File
                  selection uses base names. GitHub preserves folders.
                </p>
              </>
            )}
          </>
        )}
        <p>
          Only import code you can share. Remove private keys and sensitive data
          first.
        </p>
        <button className="black">
          <ScanLine /> Run review
        </button>
      </form>
      <button className="link" onClick={() => create({ demo: true })}>
        Load sample project
      </button>
    </>
  );
}
function Source({ file, line }) {
  useEffect(() => {
    document.querySelector(".highlight")?.scrollIntoView({ block: "nearest" });
  }, [line, file.path]);
  return (
    <div className="source">
      <div>
        <FileCode2 />
        {file.path}
      </div>
      <pre>
        {file.code.split("\n").map((row, i) => (
          <div key={i} className={line === i + 1 ? "highlight" : ""}>
            <b>{i + 1}</b>
            {row || " "}
          </div>
        ))}
      </pre>
    </div>
  );
}
const levels = ["High", "Medium", "Low"];
function Findings({ p, update, ask }) {
  const [filter, F] = useState("All"),
    [search, S] = useState(""),
    [id, I] = useState(""),
    [done, D] = useState(false);
  const open = p.findings.filter((x) => !p.resolved.includes(x.id));
  const rows = p.findings.filter(
    (x) =>
      p.resolved.includes(x.id) === done &&
      (filter === "All" || filter === x.level) &&
      (x.title + " " + x.path).toLowerCase().includes(search.toLowerCase()),
  );
  const x = rows.find((x) => x.id === id) || rows[0];
  return (
    <>
      <div className="metrics">
        {[
          ["Open findings", open.length],
          ...levels.map((l) => [l, open.filter((x) => x.level === l).length]),
          ["Reviewed", p.resolved.length],
        ].map(([l, n], i) => (
          <button
            key={l}
            onClick={() => {
              D(i === 4);
              F(i > 0 && i < 4 ? l : "All");
            }}
            className={
              "metric " +
              (i === 4
                ? done
                  ? "selected"
                  : ""
                : !done && (i ? l === filter : filter === "All")
                  ? "selected"
                  : "")
            }
          >
            <span>
              {i === 0 ? (
                <ScanLine />
              ) : i === 4 ? (
                <Check />
              ) : (
                <em className={l} />
              )}{" "}
              {l}
            </span>
            <strong>{n}</strong>
          </button>
        ))}
      </div>
      <div className="split">
        <section className="card list">
          <div className="toolbar">
            <Search />
            <input
              placeholder="Find by issue or file"
              value={search}
              onChange={(e) => S(e.target.value)}
            />
          </div>
          {rows.map((f) => (
            <button
              key={f.id}
              className={"item " + (f.id === x.id ? "chosen" : "")}
              onClick={() => I(f.id)}
            >
              <em className={f.level} />
              <div>
                <strong>{f.title}</strong>
                <small>
                  {f.path} · L{f.line}
                </small>
              </div>
              <ChevronRight />
            </button>
          ))}
          {!x && <p className="pad">No matching findings.</p>}
        </section>
        {x ? (
          <section className="card detail">
            <span className={"tag " + x.level}>{x.level} priority</span>
            <h2>{x.title}</h2>
            <Source
              file={p.files.find((f) => f.path === x.path)}
              line={x.line}
            />
            <h3>Suggested change</h3>
            <p>{x.tip}</p>
            <div className="row">
              <button
                className="black"
                onClick={() =>
                  update({ action: "resolve", id: x.id, value: !done })
                }
              >
                <Check />
                {done ? "Reopen" : "Mark reviewed"}
              </button>
              <button onClick={() => ask(x)}>
                
                Investigate
              </button>
            </div>
            <hr />
            <h3>
              <MessageSquare /> Discussion
            </h3>
            {p.notes
              .filter((n) => n.id === x.id)
              .map((n, i) => (
                <p key={i}>
                  <b>{label(n.author)}</b> {n.text}
                </p>
              ))}
            <form
              key={x.id}
              className="row"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target;
                if (
                  await update({
                    action: "note",
                    id: x.id,
                    value: f.note.value,
                  })
                )
                  f.reset();
              }}
            >
              <input
                required
                name="note"
                maxLength="1000"
                placeholder="Add a comment"
              />
              <button>Post</button>
            </form>
          </section>
        ) : (
          <div className="card pad">
            <ShieldCheck /> Select another filter to see more results.
          </div>
        )}
      </div>
    </>
  );
}
function Files({ p, initial }) {
  const [name, N] = useState(initial?.path || p.files[0].path);
  const file = p.files.find((f) => f.path === name);
  return (
    <div className="split">
      <section className="card list">
        {p.files.map((f) => (
          <button
            className={"item " + (f === file ? "chosen" : "")}
            key={f.path}
            onClick={() => N(f.path)}
          >
            <FileCode2 />
            {f.path}
          </button>
        ))}
      </section>
      <section className="card detail">
        <Source
          file={file}
          line={name === initial?.path ? initial.line : null}
        />
        <h3>Declarations</h3>
        {file.symbols.join(", ") || "None"}
      </section>
    </div>
  );
}
function Graph({ p, go }) {
  const [name, N] = useState(p.edges[0]?.from || p.files[0].path);
  return (
    <section className="card detail">
      <h2>Dependency map</h2>
      <p>Select a file to trace its local imports.</p>
      <select value={name} onChange={(e) => N(e.target.value)}>
        {p.files.map((f) => (
          <option key={f.path}>{f.path}</option>
        ))}
      </select>
      <div className="graph">
        {["to", "center", "from"].map((side, i) => {
          const names =
            i === 1
              ? [name]
              : p.edges
                  .filter((e) => e[side] === name)
                  .map((e) => e[i ? "to" : "from"]);
          return (
            <div key={side}>
              <h3>{["Imported by", "Selected file", "Imports"][i]}</h3>
              {names.map((n) => (
                <button
                  key={n}
                  className={i === 1 ? "black" : ""}
                  onClick={() => (i === 1 ? go({ path: n }) : N(n))}
                >
                  {n}
                  {}
                </button>
              ))}
              {!names.length && "None"}
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Assistant({ p, ai, focus, go, run }) {
  const [q, Q] = useState(
    focus
      ? "Explain " + focus.title + " in " + focus.path + " line " + focus.line
      : "",
  );
  const [mode, M] = useState(focus && ai ? "fix" : "ask"),
    [answer, A] = useState(null);
  return (
    <section className="card detail">
      <h2>{ai ? "AI assistant" : "Source search"}</h2>
      <p>
        {ai
          ? "Your browser’s on-device model uses matching code excerpts. Check generated code before using it."
          : "AI is off. Search returns matching code and rule findings. AI generation requires a browser with its built-in language model installed and ready."}
      </p>
      {ai && (
        <div className="tabs">
          {Object.entries({
            ask: "Question",
            fix: "Fix",
            tests: "Tests",
            docs: "Docs",
            pr: "Pull request",
          }).map(([v, t]) => (
            <button
              key={v}
              className={v === mode ? "active" : ""}
              onClick={() => M(v)}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () =>
            A(
              await assist(p, {
                question: q,
                path: focus?.path,
                line: focus?.line,
                mode,
              },ai),
            ),
          );
        }}
      >
        <textarea
          rows="3"
          required
          value={q}
          onChange={(e) => Q(e.target.value)}
          placeholder="How does checkout reserve items?"
        />
        <button className="black">
          {ai ? "Generate" : "Search"}
          
        </button>
      </form>
      {answer && (
        <>
          <hr />
          <div className="row">
            {answer.sources.map((s) => (
              <button
                key={s.path + s.start}
                onClick={() => go({ path: s.path, line: s.start })}
              >
                {s.path} L{s.start}–{s.end}
              </button>
            ))}
          </div>
          <pre className="answer">{answer.answer}</pre>
          <button onClick={() => download("response.md", answer.answer)}>
            <Download />
            Save response
          </button>
        </>
      )}
    </section>
  );
}
function App() {
  const [me, U] = useState({}),
    [list, L] = useState([]),
    [p, P] = useState(null),
    [tab, T] = useState("Review"),
    [modal, B] = useState(""),
    [error, E] = useState(""),
    [busy, W] = useState(false),
    [focus, H] = useState(null);
  async function run(fn) {
    W(true);
    E("");
    try {
      await fn();
      return true;
    } catch (e) {
      E(e.message);
      return false;
    } finally {
      W(false);
    }
  }
  function open(project) {
    P(project);
    T("Review");
    H(null);
    B("");
  }
  async function init(demo = false) {
    const m = await api("me");
    m.ai = await globalThis.LanguageModel?.availability?.().then(s=>s==="available").catch(()=>false); U(m);
    if (!m.user) return;
    const items = await api("projects");
    L(items);
    if (demo) await add({ demo: true });
    else if (items.length) open(await api("projects/" + items.at(-1)._id));
  }
  useEffect(() => {
    run(() => init());
  }, []);
  useEffect(() => {
    if (!me.user || busy) return;
    let live = true;
    const timer = setInterval(async () => {
      try {
        const l = await api("projects");
        if (!live) return;
        L(l);
        const item = l.find((i) => i._id === p?._id);
        if (p && !item) open(null);
        if (item && item.revision > p.revision) {
          const fresh = await api("projects/" + p._id);
          if (live) P(fresh);
        }
      } catch (e) {
        if (live) E(e.message);
      }
    }, 5000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [me.user, p, busy]);
  async function add(data, files, title) {
    if (files) {
      if (
        files.length > 80 ||
        files.some((f) => f.size > 80000) ||
        files.reduce((s, f) => s + f.size, 0) > 1500000
      )
        throw Error("Selection exceeds file limits.");
      data = {
        name: title,
        files: await Promise.all(
          files.map(async (f) => ({ path: f.name, code: await f.text() })),
        ),
      };
    }
    const report=await new Promise((resolve,reject)=>{
 const w=new Worker('/review.js')
 const stop=()=>{clearTimeout(timer);w.terminate()}
 const timer=setTimeout(()=>{stop();reject(Error('Review timed out. Select fewer files.'))},90000)
 w.onmessage=({data})=>{stop();data.error?reject(Error(data.error)):resolve(data)}
 w.onerror=()=>{stop();reject(Error('Could not start analyzer. Reload the site.'))}
 w.postMessage(data)
 })
 const next=await api('projects',report);
    open(next);
    L(await api("projects"));
  }
  const update = (data) =>
    run(async () => P(await api("projects/" + p._id, data)));
  function move(tab, focus = null) {
    T(tab);
    H(focus);
  }
  const go = (f) => move("Files", f);
  function report() {
    const rows = p.findings.map(
      (f) =>
        "- [" +
        (p.resolved.includes(f.id) ? "x" : " ") +
        "] " +
        f.level +
        " — " +
        f.title +
        " at " +
        f.path +
        ":" +
        f.line +
        "\n  " +
        f.tip,
    );
    download(
      "review.md",
      [
        "# " + p.name,
        new Date(p.created).toISOString(),
        p.notice,
        "Checked items mean reviewed, not fixed.",
        "## Findings",
        ...rows,
        "## Files",
        ...p.files.map(
          (f) =>
            "- " +
            f.path +
            " — " +
            f.lines +
            " lines — " +
            f.symbols.join(", "),
        ),
        "## Local imports",
        ...p.edges.map((e) => "- " + e.from + " → " + e.to),
      ].join("\n\n"),
    );
  }
  return (
    <>
      {!me.user ? (
<div className="pad"><Brand/><p>Opening CodeGuardian…</p></div>      ) : (
        <>
          <header>
            <Brand />
            <div className="row">
              <small>{me.storage}</small>
              <b>{label(me.user)}</b>
            </div>
          </header>
          <main className="workspace">{me.guest&&<p>Guest reviews stay in this tab. Download your report before refreshing or closing it.</p>}
            <div className="row top">
              <span className="eyebrow">
                <FolderGit2 /> WORKSPACE
              </span>
              <select
                aria-label="Projects"
                value={p?._id || ""}
                onChange={(e) => {
                  const id = e.target.value;
                  run(async () => open(await api("projects/" + id)));
                }}
              >
                <option disabled value="">
                  Choose project
                </option>
                {list.map((x) => (
                  <option key={x._id} value={x._id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <button className="primary" onClick={() => B("Import")}>
                <Plus />
                Import project
              </button>
            </div>
            {!p ? (
              <section className="card detail">
                <h2>Review JavaScript and TypeScript</h2>
                <Import create={(...args) => run(() => add(...args))} />
              </section>
            ) : (
              <>
                <div className="heading">
                  <div>
                    <h1>{p.name}</h1>
                    <small>
                      {p.files.length} file{p.files.length === 1 ? "" : "s"} ·{" "}
                      {p.files.reduce((n, f) => n + f.lines, 0)} line
                      {p.files.length === 1 && p.files[0].lines === 1
                        ? ""
                        : "s"}{" "}
                      · {new Date(p.created).toLocaleString()}
                    </small>
                    {p.notice && <p>{p.notice}</p>}
                  </div>
                  <div className="row">
                    {!me.guest && <button onClick={() => B("Team")}>
                      <Users />
                      Team ({p.members.length})
                    </button>}
                    <button onClick={report}>
                      <Download />
                      Report
                    </button>
                    {me.user === p.owner && (
                      <button
                        title="Delete project"
                        onClick={() => B("Delete")}
                      >
                        <Trash2 />
                      </button>
                    )}
                  </div>
                </div>
                <nav>
                  {[
                    ["Review", ScanLine],
                    ["Files", FileCode2],
                    ["Dependencies", Network],
                    [
                      me.ai ? "AI assistant" : "Source search",
                      Search,
                    ],
                  ].map(([name, Icon]) => (
                    <button
                      key={name}
                      className={tab === name ? "current" : ""}
                      onClick={() => move(name)}
                    >
                      <Icon />
                      {name}
                    </button>
                  ))}
                </nav>
                <div key={p._id}>
                  {tab === "Review" ? (
                    <Findings
                      p={p}
                      update={update}
                      ask={(x) =>
                        move(me.ai ? "AI assistant" : "Source search", x)
                      }
                    />
                  ) : tab === "Files" ? (
                    <Files p={p} initial={focus} />
                  ) : tab === "Dependencies" ? (
                    <Graph p={p} go={go} />
                  ) : (
                    <Assistant {...{ p, focus, go, run }} ai={me.ai} />
                  )}
                </div>
              </>
            )}
          </main>
          {modal && (
            <div className="overlay">
              <section className="card dialog">
                <button className="close" onClick={() => B("")}>
                  <X />
                </button>
                {modal === "Import" ? (
                  <Import create={(...args) => run(() => add(...args))} />
                ) : modal === "Team" ? (
                  <>
                    <h2>Project members</h2>
                    <p>{p.members.map(label).join(", ")}</p>
                    {me.user.startsWith("~")
                      ? "Create an account to share projects."
                      : me.user === p.owner && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (
                                await update({
                                  action: "invite",
                                  value: e.target.username.value
                                    .trim()
                                    .toLowerCase(),
                                })
                              )
                                B("");
                            }}
                          >
                            <p>
                              Use the ID from a signed-in teammate’s header. They also need site access. Members can read all files, post comments and mark
                              findings reviewed.
                            </p>
                            <input
                              name="username"
                              required
                              placeholder="16-character member ID"
                            />
                            <button className="black">Add member</button>
                          </form>
                        )}
                  </>
                ) : (
                  <>
                    <h2>Delete this project?</h2>
                    <p>All files and comments will be removed for everyone.</p>
                    <button
                      className="black"
                      onClick={() =>
                        run(async () => {
                          await api("projects/" + p._id + "/delete", {});
                          open(null);
                          await init();
                        })
                      }
                    >
                      Delete permanently
                    </button>
                  </>
                )}
              </section>
            </div>
          )}
        </>
      )}
      {error && (
        <button className="error" onClick={() => E("")}>
          {error}
          <X />
        </button>
      )}
      {busy && (
        <div className="overlay">
          <span className="loading">Working…</span>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
