// Installs the package into a scratch app outside the repo, the way a user
// would, and checks it there: every export typechecks under NodeNext and
// bundler resolution, and Select, Menu and DatePicker work in happy-dom.
//
//   node scripts/test-install.mjs                     build and pack this repo
//   node scripts/test-install.mjs 0.1.0-beta.24-fork.1  that version from npm
//   node scripts/test-install.mjs --tarball <file>    an existing tarball
import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"))
const app = realpathSync(mkdtempSync(path.join(tmpdir(), "ui-sdk-effect-install-")))
const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, stdio: "inherit" })
const installed = (name) =>
  JSON.parse(
    readFileSync(
      createRequire(path.join(root, "package.json")).resolve(`${name}/package.json`),
      "utf8"
    )
  ).version

const [flag, value] = process.argv.slice(2)
let source
if (flag === "--tarball") {
  copyFileSync(path.resolve(value), path.join(app, "package.tgz"))
  source = "file:./package.tgz"
} else if (flag) {
  source = flag
} else {
  run("pnpm", ["build"], root)
  const packed = execFileSync(
    "pnpm",
    ["pack", "--pack-destination", app, "--json"],
    { cwd: root, encoding: "utf8" }
  )
  source = `file:./${path.basename(JSON.parse(packed).filename)}`
}
console.log(`Installing ${manifest.name} from ${source} into ${app}`)

writeFileSync(
  path.join(app, "package.json"),
  JSON.stringify(
    {
      name: "ui-sdk-effect-install-check",
      private: true,
      type: "module",
      dependencies: {
        [manifest.name]: source,
        "@ui-sdk/core": manifest.devDependencies["@ui-sdk/core"],
        effect: manifest.devDependencies.effect,
      },
      devDependencies: {
        "happy-dom": installed("happy-dom"),
        typescript: installed("typescript"),
        vitest: installed("vitest"),
      },
    },
    null,
    2
  )
)

const subpaths = Object.keys(manifest.exports).filter(
  (subpath) => subpath !== "./package.json"
)
writeFileSync(
  path.join(app, "exports.ts"),
  subpaths
    .map(
      (subpath, index) =>
        `import * as entry${index} from "${manifest.name}${subpath.slice(1)}"`
    )
    .join("\n") +
    `\nexport const entries = [${subpaths.map((_, index) => `entry${index}`).join(", ")}]\n`
)
writeFileSync(
  path.join(app, "exports.test.ts"),
  `import { expect, test } from "vitest"

test.each(${JSON.stringify(subpaths.map((subpath) => manifest.name + subpath.slice(1)))})(
  "%s loads",
  async (name) => {
    expect(Object.keys(await import(name)).length).toBeGreaterThan(0)
  }
)
`
)
const compilerOptions = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: "ES2022",
  lib: ["ES2022", "DOM", "DOM.Iterable"],
  types: [],
}
for (const [name, options] of Object.entries({
  nodenext: { module: "NodeNext", moduleResolution: "NodeNext" },
  bundler: { module: "ESNext", moduleResolution: "bundler" },
})) {
  writeFileSync(
    path.join(app, `tsconfig.${name}.json`),
    JSON.stringify({
      compilerOptions: { ...compilerOptions, ...options },
      files: ["exports.ts", "consumer.test.ts"],
    })
  )
}
copyFileSync(
  path.join(root, "scripts/install-check/consumer.test.ts"),
  path.join(app, "consumer.test.ts")
)

try {
  run("pnpm", ["install", "--strict-peer-dependencies"], app)
  const resolved = realpathSync(path.join(app, "node_modules", manifest.name))
  if (resolved.startsWith(root + path.sep) || !resolved.startsWith(app)) {
    throw new Error(`${manifest.name} resolved to ${resolved}, not the scratch app.`)
  }
  const files = readdirSync(path.join(resolved, "dist"))
  // A module only another one re-exports is never imported here by name, so
  // its declaration's absence shows nowhere but in this list.
  const untyped = files.filter(
    (file) => file.endsWith(".js") && !files.includes(file.replace(/\.js$/, ".d.ts"))
  )
  if (untyped.length) {
    throw new Error(`No declaration ships for ${untyped.join(", ")}.`)
  }
  const declarations = files.filter((file) => file.endsWith(".d.ts"))
  for (const name of ["nodenext", "bundler"]) {
    console.log(`Typechecking ${subpaths.length} exports under ${name} resolution`)
    run("pnpm", ["exec", "tsc", "-p", `tsconfig.${name}.json`], app)
    // skipLibCheck hides a declaration's broken import, so every one of the
    // package's declarations must be in the program.
    const listed = execFileSync(
      "pnpm",
      ["exec", "tsc", "-p", `tsconfig.${name}.json`, "--listFilesOnly"],
      { cwd: app, encoding: "utf8" }
    )
    const missing = declarations.filter(
      (file) => !listed.includes(path.join(resolved, "dist", file))
    )
    if (missing.length) {
      throw new Error(`Under ${name}, nothing reaches ${missing.join(", ")}.`)
    }
  }
  run("pnpm", ["exec", "vitest", "run", "--root", app], app)
} catch (error) {
  console.error(`The install check failed. The scratch app is kept at ${app}.`)
  throw error
}
rmSync(app, { recursive: true, force: true })
console.log(`${manifest.name} installs and works from ${source}.`)
