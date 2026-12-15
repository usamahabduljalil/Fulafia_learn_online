import { expect, test } from "@playwright/test";

test("unauthenticated research and classroom routes require sign-in", async ({ page, context }) => {
  await context.clearPermissions();
  for (const route of ["/dashboard", "/analytics/30000000-0000-0000-0000-000000000001", "/session/30000000-0000-0000-0000-000000000001"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
  }
});

test("public interface renders without page errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "FULAFIA Online Class" })).toBeVisible();
  if (process.env.RESEARCH_SCREENSHOT_DIR) {
    await page.screenshot({ path: `${process.env.RESEARCH_SCREENSHOT_DIR}/landing.png`, fullPage: true });
  }
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
  if (process.env.RESEARCH_SCREENSHOT_DIR) {
    await page.screenshot({ path: `${process.env.RESEARCH_SCREENSHOT_DIR}/login.png`, fullPage: true });
  }
  expect(errors).toEqual([]);
});
