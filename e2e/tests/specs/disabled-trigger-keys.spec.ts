import { expect, test } from "../fixtures"

// A Button whose element is also a Dialog's trigger opens it on a click,
// Enter and Space while enabled, and on none of them while either part is
// disabled.
for (const element of ["link", "button"] as const) {
  for (const disabled of ["button", "trigger", "neither"] as const) {
    for (const press of ["click", "Enter", "Space"] as const) {
      const opens = disabled === "neither"
      test(`a ${element} with ${disabled} disabled ${opens ? "opens" : "stays closed"} on ${press}`, async ({
        page,
        open,
      }) => {
        await open("disabled-trigger-keys", { element, disabled })
        const trigger = page.getByText("Open")
        if (opens) {
          await expect(trigger).not.toHaveAttribute("aria-disabled")
        } else {
          await expect(trigger).toHaveAttribute("aria-disabled", "true")
        }
        if (press === "click") {
          await trigger.click({ force: true })
        } else {
          await trigger.press(press)
        }
        const dialog = page.getByRole("dialog", { name: "Details" })
        if (opens) {
          await expect(dialog).toBeVisible()
        } else {
          // A dialog opens within a frame of the press.
          await page.waitForTimeout(100)
          await expect(dialog).toHaveCount(0)
          await expect(page).toHaveURL(/^[^#]*$/)
        }
      })
    }
  }
}
