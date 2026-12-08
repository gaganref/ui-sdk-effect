import { expect, test } from "../fixtures"

// A part that refuses presses takes none, in a document and in a shadow root:
// the author's click handler doesn't run and its form doesn't submit.
for (const where of ["a document", "a shadow root"] as const) {
  const options = where === "a shadow root" ? { shadow: "" } : {}

  for (const press of ["click", "Enter", "Space"] as const) {
    test(`a refusing submit button in ${where} takes no ${press}`, async ({
      page,
      open,
    }) => {
      await open("shadow-guard", options)
      const save = page.getByRole("button", { name: "Save" })
      if (press === "click") {
        await save.click({ force: true })
      } else {
        await save.press(press)
      }
      await page.getByRole("button", { name: "Own" }).click()
      await expect(page.locator("#presses")).toHaveText("1")
      await expect(page.locator("#submits")).toHaveText("0")
    })
  }
}
