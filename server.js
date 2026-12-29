import world from "./api/world.js";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import handler from "./api/room.js";
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/api/room" || path === "/api/world") {
    let raw = "";
    for await (const c of req) {
      raw += c;
      if (raw.length > 24000) return res.end();
    }
    try {
      req.body = JSON.parse(raw);
    } catch {
      return res.end();
    }
    res.status = (n) => {
      res.statusCode = n;
      return res;
    };
    res.json = (o) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(o));
    };
    return (path === "/api/world" ? world : handler)(req, res);
  }
  try {
    if (path !== "/" && !/^\/(?:favicon\.ico|icon-(?:96|180|192|512)\.png)$/.test(path) && !/^\/assets\/[\w.-]+$/.test(path)) throw Error();
    res.setHeader(
      "Content-Type",
      path === "/"
        ? "text/html; charset=utf-8"
        : path.endsWith(".ico") ? "image/x-icon"
        : path.endsWith(".json") ? "application/manifest+json"
        : path.endsWith(".png") ? "image/png"
        : path.endsWith(".mp3") ? "audio/mpeg"
        : path.endsWith(".webp")
          ? "image/webp"
          : path.endsWith(".css")
            ? "text/css"
            : "text/javascript",
    );
    res.end(await readFile("dist" + (path === "/" ? "/index.html" : path)));
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(Number(process.env.PORT)||3000);
