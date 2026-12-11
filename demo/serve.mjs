// Serves the slide show in this folder on http://localhost:5000. It has no dependencies.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const types = { "/index.html": "text/html; charset=utf-8", "/icon.svg": "image/svg+xml", "/hand-dots.svg": "image/svg+xml" };

createServer(async (request, response) => {
  const path = request.url === "/" ? "/index.html" : request.url?.split("?")[0] ?? "";
  if (!(path in types)) {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, { "content-type": types[path] });
  response.end(await readFile(fileURLToPath(new URL(`.${path}`, import.meta.url))));
}).listen(5000, () => console.log("Slide show: http://localhost:5000"));
