// Serves the built demo page on this computer only: npm run demo
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import path from "node:path"

const ROOT = path.resolve("site")
const PORT = Number(process.env.PORT ?? 4173)
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".txt": "text/plain" }

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost")
  const file = path.join(ROOT, pathname === "/" ? "index.html" : decodeURIComponent(pathname))
  try {
    if (!file.startsWith(ROOT + path.sep)) throw new Error("outside the page")
    const content = await readFile(file)
    response.writeHead(200, { "Content-Type": `${TYPES[path.extname(file)] ?? "application/octet-stream"}; charset=utf-8` }).end(content)
  } catch {
    response.writeHead(404).end("Not found")
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`))
