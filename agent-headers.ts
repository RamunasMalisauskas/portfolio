import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Connect, Plugin, PreviewServer, ViteDevServer } from "vite";

const link =
  '</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"';

function attach(server: ViteDevServer | PreviewServer): void {
  const markdown = resolve(server.config.root ?? process.cwd(), "public/index.md");
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const url = (req.url ?? "").split("?")[0];
    const home = url === "/" || url === "/index.html";
    if (!home) {
      next();
      return;
    }

    res.setHeader("Link", link);
    const accept = String(req.headers.accept ?? "");
    if (!accept.includes("text/markdown")) {
      next();
      return;
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader("Vary", "Accept");
    res.end(readFileSync(markdown));
  };

  server.middlewares.use(middleware);
}

export function agentHeaders(): Plugin {
  return {
    name: "agent-headers",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
