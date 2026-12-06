// Compiles `src` one file to one module in `dist`, with declarations, then
// adds `.js` to relative imports, which sources leave off and Node's ESM
// resolver needs. Adapted from vercel-labs/ui's scripts/build (Apache-2.0).
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

const packageDir = path.resolve(import.meta.dirname, "..")
const outDir = path.join(packageDir, "dist")
const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc")

rmSync(outDir, { recursive: true, force: true })
execFileSync(
  process.execPath,
  [tsc, "-p", "tsconfig.json", "--noEmit", "false", "--declaration", "--rootDir", "src", "--outDir", "dist"],
  { cwd: packageDir, stdio: "inherit" }
)

const relativeImport = /(\bfrom\s*|\bimport\s*\(\s*)(["'])(\.{1,2}(?:\/[^"']*)?)\2/g

for (const file of readdirSync(outDir, { recursive: true })) {
  if (!/\.(js|d\.ts)$/.test(file)) {
    continue
  }
  const filePath = path.join(outDir, file)
  const source = readFileSync(filePath, "utf8")
  const rewritten = source.replace(relativeImport, (_, keyword, quote, specifier) => {
    const target = path.resolve(path.dirname(filePath), specifier)
    const resolved = existsSync(`${target}.js`)
      ? `${specifier}.js`
      : existsSync(path.join(target, "index.js"))
        ? `${specifier.replace(/\/$/, "")}/index.js`
        : null
    if (!resolved) {
      throw new Error(`Can't resolve "${specifier}" from ${filePath}.`)
    }
    return `${keyword}${quote}${resolved}${quote}`
  })
  if (rewritten !== source) {
    writeFileSync(filePath, rewritten)
  }
}
