import { test, expect } from "@playwright/test";

test("short desktop and mobile viewports can scroll the sidebar; tab icon loads", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 540 });
  await page.goto("/");
  const icon = page.locator('link[rel="icon"][type="image/svg+xml"]');
  const href = await icon.getAttribute("href");
  expect(href).toBeTruthy();
  const response = await page.request.get(href!);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/svg+xml");
  expect(await response.text()).toContain("#BE123C");
  await page.getByRole("button", { name: "Try Live Demo" }).click();
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible(
    { timeout: 60000 },
  );
  const sidebar = page.getByRole("complementary", {
    name: "Workspace sidebar",
  });
  for (const viewport of [
    { width: 1280, height: 540 },
    { width: 390, height: 560 },
  ]) {
    await page.setViewportSize(viewport);
    if (viewport.width < 900)
      await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(sidebar).toBeVisible();
    await sidebar.hover();
    const pageScroll = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 1500);
    await expect
      .poll(() => sidebar.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await expect(
      sidebar.getByRole("button", { name: "Account settings", exact: true }),
    ).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
    await page.mouse.wheel(0, -2000);
    await expect.poll(() => sidebar.evaluate((el) => el.scrollTop)).toBe(0);
    await sidebar
      .getByRole("button", { name: /Apex Technologies.*plan/ })
      .click();
    const menu = sidebar.locator(".org-menu");
    await expect(
      menu.getByRole("button", { name: "Nova Digital Solutions", exact: true }),
    ).toBeVisible();
    const menuBounds = await menu.boundingBox();
    const sidebarBounds = await sidebar.boundingBox();
    expect(menuBounds!.x + menuBounds!.width).toBeLessThanOrEqual(
      sidebarBounds!.x + sidebarBounds!.width,
    );
    await sidebar
      .getByRole("button", { name: /Apex Technologies.*plan/ })
      .click();
    if (viewport.width < 900)
      await sidebar.getByRole("link", { name: "Customers", exact: true }).click();
  }
});
