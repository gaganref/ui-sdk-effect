// `PartAttributesProvider`, in its own module with the code that turns what
// it gives into attributes, so only a page that renders one ships that code.
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type Given, PartAttributesKey, startGiving } from "./create-parts"

// "a b", ["a", ["b", false]], { a: true } and the like, as class names.
const classNames = (value: unknown) =>
  [value]
    .flat(Infinity)
    .flatMap((name) =>
      typeof name === "string"
        ? [name]
        : name && typeof name === "object"
          ? Object.keys(name).filter(
              (key) => (name as Record<string, unknown>)[key]
            )
          : []
    )
    .flatMap((name) => name.split(/\s+/).filter(Boolean))

// { color: "red", "--gap": "4px", marginTop: 0 } as declarations. Numbers are
// pixels, as core takes them, apart from custom properties and the
// properties that take a plain number.
const unitless =
  /^(?:--|(?:animation-iteration-count|aspect-ratio|column-count|columns|fill-opacity|flex|flex-grow|flex-shrink|font-weight|grid-(?:area|column|row)(?:-end|-start)?|line-clamp|line-height|opacity|order|orphans|scale|stroke-opacity|stroke-width|tab-size|widows|z-index|zoom)$)/

const declarations = (style: object) =>
  Object.entries(style)
    .filter(([, value]) => value != null && value !== false)
    .map(([key, value]) => {
      const property = key.startsWith("--")
        ? key
        : key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
      const px = typeof value === "number" && value && !unitless.test(property)
      return `${property}:${value}${px ? "px" : ""}`
    })
    .join(";")

// What the function returns for a part, as the attributes Effect UI writes:
// strings, numbers, `true` as an empty value, and a class or style in any
// form core takes. `false`, `null` and the rest leave the attribute out.
function attributesOf(given: PartAttributes, slot: string) {
  const returned = given(slot as never, {}) ?? {}
  const result: Record<string, string> = {}
  for (const name in returned) {
    const value = returned[name]
    if (name === "class") {
      const names = classNames(value)
      if (names.length > 0) {
        result.class = names.join(" ")
      }
    } else if (name === "style") {
      const style =
        value && typeof value === "object"
          ? declarations(value)
          : typeof value === "string"
            ? value
            : ""
      if (style) {
        result.style = style
      }
    } else if (typeof value === "string" || typeof value === "number") {
      result[name] = String(value)
    } else if (value === true) {
      result[name] = ""
    }
  }
  return result
}

// The same map for the same provider above, primitive and function, so the
// parts below render again only when one of them changes.
const chained = new WeakMap<
  object,
  WeakMap<Primitive, WeakMap<object, Given>>
>()
const root = {}
function chain(
  above: Given | undefined,
  primitive: Primitive,
  attributes: PartAttributes
) {
  let byPrimitive = chained.get(above ?? root)
  if (!byPrimitive) {
    chained.set(above ?? root, (byPrimitive = new WeakMap()))
  }
  let byFunction = byPrimitive.get(primitive)
  if (!byFunction) {
    byPrimitive.set(primitive, (byFunction = new WeakMap()))
  }
  let given = byFunction.get(attributes)
  if (!given) {
    byFunction.set(
      attributes,
      (given = new Map([...(above ?? []), [primitive, attributes]]))
    )
  }
  return given
}

const isFunction = (value: unknown): value is Function =>
  typeof value === "function"

const Props = Schema.Struct({
  primitive: Schema.declare((value): value is Primitive => isFunction(value), {
    identifier: "UiSdk.Primitive",
  }),
  attributes: Schema.declare(
    (value): value is PartAttributes => isFunction(value),
    { identifier: "UiSdk.PartAttributesFunction" }
  ),
})

const GivenSchema = Schema.declare(
  (value): value is Given => value instanceof Map,
  { identifier: "UiSdk.PartAttributes" }
)

/**
 * Gives every part of a primitive whose root is inside it its attributes,
 * like the classes of a theme, without a component around each part. The
 * nearest one wins, and other primitives' parts are left alone. A part's own
 * attributes are on its element, so the function gets none, and what it
 * returns joins them: its classes join the part's and the author's, its
 * style declarations come after theirs, and the rest go over the author's.
 * A part connected through a controller, like a trigger outside the root,
 * takes the one around its root once that root has rendered.
 * @example
 * PartAttributesProvider(h, {
 *   props: {
 *     primitive: tabs,
 *     attributes: (slot) => ({ class: theme[slot] }),
 *   },
 *   view: () => Tabs(h, { view: (tabs) => tabs.root(h.div) }),
 * })
 * @experimental
 */
const PartAttributesProvider = Html.component({
  name: "PartAttributesProvider",
  props: Props,
  model: Schema.Struct({}),
  message: Schema.Never,
  shares: {
    key: PartAttributesKey,
    schema: GivenSchema,
    value: ({ props, reads }) =>
      chain(
        reads.above as Given | undefined,
        props.primitive,
        props.attributes
      ),
  },
  reads: { above: { provider: "self", optional: true } },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  parts: () => ({}),
})

startGiving(attributesOf)

export { PartAttributesProvider }
