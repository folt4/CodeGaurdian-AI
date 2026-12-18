import { allowed } from "./review.js";
export async function github(input) {
  const match = String(input)
    .trim()
    .match(/^(?:https:\/\/github\.com\/)?([\w-]+)\/([\w.-]+?)\/?$/);
  if (!match || /^\.+$/.test(match[2]))
    throw Error("Enter owner/repository or its GitHub URL.");
  const repo = match[1] + "/" + match[2].replace(/\.git$/, "");
  async function get(path) {
    const r = await fetch(
      "https://api.github.com/repos/" + repo + "/git/" + path,
      {
        redirect: "error",
        headers: {
          Accept: "application/vnd.github+json",
          
        },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!r.ok)
      throw Error(
        "GitHub returned " + r.status + ". Check public access and API limits.",
      );
    return r.json();
  }
  const tree = await get("trees/HEAD?recursive=1");
  const candidates = tree.tree.filter(
    (t) => t.type === "blob" && t.mode !== "120000" && allowed(t.path),
  );
  const files = [];
  let bytes = 0;
  for (const t of candidates) {
    if (files.length === 20) break;
    if (t.size > 80000 || bytes + t.size > 1500000) continue;
    const blob = await get("blobs/" + t.sha);
    files.push({
      path: t.path,
      code: new TextDecoder().decode(Uint8Array.from(atob(blob.content), c=>c.charCodeAt(0))),
    });
    bytes += t.size;
  }
  return {
    name: repo,
    files,
    notice:
      "Snapshot " +
      tree.sha.slice(0, 7) +
      " · " +
      files.length +
      " of " +
      candidates.length +
      " matching files imported" +
      (tree.truncated ? " (partial tree)" : ""),
  };
}
