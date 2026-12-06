import type { IncomingMessage, ServerResponse } from "node:http"
import path from "node:path"
import type { Plugin } from "vite"

// Answers /__ssr?fixture=<name>&framework=<name>&url=<page url> with the
// fixture rendered in Node, as a real server would, for the *-ssr fixtures.
// Development loads the renderer through Vite. Preview loads dist-ssr's build.
type Renderer = {
  renderFixture: (fixture: string, url: string) => Promise<string>
}

const renderers: Record<string, string> = {
  effect: "/src/ssr/effect.ts",
}

function ssrFixtures() {
  const handle =
    (load: (entry: string) => Promise<Renderer>) =>
    async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      const { originalUrl } = req as IncomingMessage & { originalUrl?: string }
      const url = new URL(originalUrl ?? req.url ?? "", "http://localhost")
      if (url.pathname !== "/__ssr") {
        return next()
      }
      const fixture = url.searchParams.get("fixture")
      const framework = url.searchParams.get("framework") ?? ""
      const page = url.searchParams.get("url")
      const entry = renderers[framework]
      if (!fixture || !page || !entry) {
        res.statusCode = 404
        res.end(`No server renderer for ${framework || "that framework"}.`)
        return
      }
      try {
        const html = await (await load(entry)).renderFixture(fixture, page)
        res.setHeader("content-type", "text/html")
        res.end(html)
      } catch (error) {
        res.statusCode = 500
        res.end(
          error instanceof Error
            ? (error.stack ?? error.message)
            : String(error)
        )
      }
    }
  return {
    name: "ssr-fixtures",
    configureServer(server) {
      server.middlewares.use(
        handle((entry) => server.ssrLoadModule(entry) as Promise<Renderer>)
      )
    },
    configurePreviewServer(server) {
      // The entries build to dist-ssr/<name>.js.
      const built = (entry: string) =>
        path.resolve(
          server.config.root,
          "dist-ssr",
          `${path.basename(entry, path.extname(entry))}.js`
        )
      server.middlewares.use(handle((entry) => import(built(entry))))
    },
  } satisfies Plugin
}

export { ssrFixtures }
