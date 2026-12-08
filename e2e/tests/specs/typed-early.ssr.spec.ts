import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"

// Only *-ssr projects render on the server first.
test.beforeEach(({ framework }) => {
  test.skip(!framework.endsWith("-ssr"), "Only for server-rendered fixtures.")
})

const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true })

const model = async (page: Page) =>
  JSON.parse((await page.locator("#model").textContent()) ?? "{}") as Record<
    string,
    string
  >

// Text typed into inputs whose value the model owns, while the page is still
// the server's markup, stays and reaches the model once the page hydrates,
// whichever input has focus then.
for (const [title, order, blur] of [
  ["the last input has focus", ["one", "two", "three", "four"], false],
  ["the first input has focus", ["four", "three", "two", "one"], false],
  ["no input has focus", ["one", "two", "three", "four"], true],
  ["only later inputs were typed in", ["three", "four"], true],
] as const) {
  test(`text typed before hydration stays when ${title}`, async ({
    page,
    open,
  }) => {
    await open("typed-early", { hydrate: "manual" })
    for (const name of order) {
      await field(page, name).focus()
      await page.keyboard.type(name)
    }
    if (blur) {
      await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    }
    await page.evaluate(() =>
      (window as unknown as { hydrate: () => void }).hydrate()
    )
    const typed = Object.fromEntries(order.map((name) => [name, name]))
    await expect.poll(() => model(page)).toEqual(typed)
    for (const name of order) {
      await expect(field(page, name)).toHaveValue(name)
    }
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __hydrationErrors: string[] })
            .__hydrationErrors
      )
    ).toEqual([])
  })
}
