import { test, expect } from "@playwright/test";

test.describe("Smoke — TF1+ QA Cockpit", () => {
  test("charge le Dashboard global (/) sans erreur console critique", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page).toHaveURL("/");
    await expect(page.locator("body")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("charge le Cockpit (/cockpit) sans erreur console critique", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/cockpit");
    await expect(page).toHaveURL(/\/cockpit/);
    await expect(page.locator("body")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
