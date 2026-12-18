import ts from "typescript";
import posix from "path-browserify";


export const allowed = (p) =>
  typeof p === "string" &&
  p.length < 200 &&
  /^[\w@() .\[\]/-]+\.[cm]?[jt]sx?$/i.test(p) &&
  !p
    .split("/")
    .some(
      (x) =>
        !x ||
        x.startsWith(".") ||
        ["node_modules", "dist", "build", "coverage", "vendor"].includes(x),
    ) &&
  !/\.min\.|\.d\.ts$/.test(p);
export function validate(files) {
  if (!Array.isArray(files) || !files.length || files.length > 80)
    throw Error("Choose 1–80 JS or TS files.");
  const paths = new Set();
  let total = 0;
  return files.map((f) => {
    if (
      !allowed(f?.path) ||
      paths.has(f.path) ||
      typeof f.code !== "string" ||
      new TextEncoder().encode(f.code).length > 80000 ||
      (total += new TextEncoder().encode(f.code).length) > 1500000
    )
      throw Error(
        "Check filenames, duplicate paths and size limits (80 KB per file, 1.5 MB total).",
      );
    paths.add(f.path);
    return { path: f.path, code: f.code };
  });
}
const rules = {
  syntax: [
    "High",
    "Syntax error",
    "Correct the syntax before running the project.",
  ],
  assign: [
    "High",
    "Assignment inside a condition",
    "Check whether this should compare two values using ===.",
  ],
  loose: [
    "Medium",
    "Loose equality check",
    "Use strict equality after checking that both values have the expected type.",
  ],
  empty: [
    "Medium",
    "Error silently ignored",
    "Handle the error or rethrow it so callers can respond.",
  ],
  any: [
    "Low",
    "Explicit any type",
    "Use a specific type or narrow an unknown value.",
  ],
  debug: [
    "Low",
    "Debugger statement",
    "Remove the breakpoint before shipping.",
  ],
  log: [
    "Low",
    "Console output",
    "Check whether this belongs in production. Avoid logging private data.",
  ],
  fall: [
    "Medium",
    "Switch case falls through",
    "Check whether you need a break or return here.",
  ],
  promise: [
    "Medium",
    "Async callback in forEach",
    "Use for…of with await for sequential work, or await Promise.all with map for parallel work.",
  ],
  unreachable: [
    "Medium",
    "Unreachable statement",
    "Move this statement before the return or remove it.",
  ],
};
export function analyze(input) {
  const files = validate(input),
    findings = [],
    edges = [];
  for (const f of files) {
    const s = ts.createSourceFile(f.path, f.code, ts.ScriptTarget.Latest, true);
    f.symbols = [];
    f.lines = f.code.split("\n").length;
    function add(key, pos, detail) {
      const [level, title, tip] = rules[key],
        { line, character } = s.getLineAndCharacterOfPosition(pos);
      const id = crypto.randomUUID();
findings.push({
        id,
        level,
        title,
        tip: detail || tip,
        path: f.path,
        line: line + 1,
        column: character + 1,
      });
    }
    for (const d of s.parseDiagnostics.slice(0, 10))
      add(
        "syntax",
        d.start,
        ts.flattenDiagnosticMessageText(d.messageText, " "),
      );
    function visit(n) {
      const k = ts.SyntaxKind;
      if (
        (ts.isFunctionDeclaration(n) ||
          ts.isClassDeclaration(n) ||
          ts.isMethodDeclaration(n) ||
          ts.isVariableDeclaration(n)) &&
        n.name
      )
        f.symbols.push(n.name.getText(s).slice(0, 90));
      if (
        ts.isImportDeclaration(n) ||
        ts.isExportDeclaration(n) ||
        (ts.isCallExpression(n) &&
          ["require", "import"].includes(n.expression.getText(s)))
      ) {
        const spec = n.moduleSpecifier || n.arguments?.[0];
        if (spec && ts.isStringLiteral(spec) && spec.text.startsWith(".")) {
          const base = posix.join(posix.dirname(f.path), spec.text);
          const target = files.find((t) =>
            [
              t.path,
              t.path.replace(/\.[cm]?[jt]sx?$/, ""),
              t.path.replace(/\/index\.[jt]sx?$/, ""),
            ].includes(base),
          );
          if (
            target &&
            !edges.some((e) => e.from === f.path && e.to === target.path)
          )
            edges.push({ from: f.path, to: target.path });
        }
      }
      if (ts.isBinaryExpression(n)) {
        if (
          [k.EqualsEqualsToken, k.ExclamationEqualsToken].includes(
            n.operatorToken.kind,
          )
        )
          add("loose", n.operatorToken.getStart(s));
        if (
          n.operatorToken.kind === k.EqualsToken &&
          (ts.isIfStatement(n.parent) || ts.isWhileStatement(n.parent)) &&
          n.parent.expression === n
        )
          add("assign", n.getStart(s));
      }
      if (ts.isCatchClause(n) && !n.block.statements.length)
        add("empty", n.getStart(s));
      if (n.kind === k.AnyKeyword) add("any", n.getStart(s));
      if (ts.isDebuggerStatement(n)) add("debug", n.getStart(s));
      if (ts.isCallExpression(n)) {
        if (n.expression.getText(s) === "console.log")
          add("log", n.getStart(s));
        if (
          ts.isPropertyAccessExpression(n.expression) &&
          n.expression.name.text === "forEach" &&
          n.arguments[0]?.modifiers?.some((m) => m.kind === k.AsyncKeyword)
        )
          add("promise", n.getStart(s));
      }
      if (ts.isBlock(n))
        n.statements.forEach((v, i, a) => {
          if (i && ts.isReturnStatement(a[i - 1]))
            add("unreachable", v.getStart(s));
        });
      if (
        ts.isCaseClause(n) &&
        n.statements.length &&
        n !== n.parent.clauses.at(-1) &&
        ![
          k.BreakStatement,
          k.ThrowStatement,
          k.ReturnStatement,
          k.ContinueStatement,
        ].includes(n.statements.at(-1).kind)
      )
        add("fall", n.getStart(s));
      ts.forEachChild(n, visit);
    }
    visit(s);
    if (findings.length > 500)
      throw Error("More than 500 findings. Import a smaller selection.");
  }
  const weight = { High: 0, Medium: 1, Low: 2 };
  return {
    files,
    findings: findings.sort((a, b) => weight[a.level] - weight[b.level]),
    edges,
  };
}
export const sample = [
  {
    path: "src/checkout.ts",
    code: `import { total } from './cart'
import { reserve } from './inventory'
import { notify } from './mail'

export async function checkout(items: string[], paid: boolean) {
  const amount = total(items)
  if (paid = true) {
    items.forEach(async item => await reserve(item))
    await notify(amount)
    return amount
  }
  return 0
}`,
  },
  {
    path: "src/cart.ts",
    code: `import { price } from './catalog'

export function total(items: string[]) {
  if (items.length == 0) return 0
  return items.reduce((sum, id) => sum + price(id), 0)
}`,
  },
  {
    path: "src/inventory.ts",
    code: `const stock = new Set(['tea', 'coffee'])
export async function reserve(id: string) {
  if (!stock.delete(id)) throw Error('Out of stock')
}`,
  },
  {
    path: "src/mail.ts",
    code: `export async function notify(amount: number) {
  try {
    await fetch('/receipt', {method:'POST', body:String(amount)})
  } catch (error) {}
}`,
  },
  {
    path: "src/catalog.ts",
    code: `const prices: Record<string, number> = { tea: 4, coffee: 6 }
export function price(id: string) {
  return prices[id] ?? 0
}`,
  },
  {
    path: "src/index.ts",
    code: `import { checkout } from './checkout'
export async function submit(order: any) {
  console.log(order)
  return checkout(order.items, order.paid)
}`,
  },
];
