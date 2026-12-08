// Installs @iodis/theme, @iodis/link and @iodis/button the way a consumer does (`shadcn add @iodis/...`), from the locally built
// registry: a throwaway static server exposes registry/dist at /r/ for the @iodis namespace in components.json.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../../registry/dist/", import.meta.url));
const server = createServer(async (req, res) => {
  const name = /^\/r\/([a-z0-9-]+\.json)$/.exec(req.url ?? "")?.[1];
  try {
    if (!name) throw new Error("not found");
    res.writeHead(200, { "content-type": "application/json" }).end(await readFile(dist + name));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(3101, "127.0.0.1", resolve));
// Async spawn: spawnSync would block the event loop and the server above could not answer shadcn.
const code = await new Promise((resolve) => {
  const child = spawn("pnpm", ["exec", "shadcn", "add", "@iodis/theme", "@iodis/link", "@iodis/button", "--yes", "--overwrite"], { stdio: "inherit" });
  child.on("close", (c) => resolve(c ?? 1));
  child.on("error", () => resolve(1));
});
server.close();
process.exit(code);
