import { test, expect } from "@playwright/test";
test("business modules: customer, invoice, task, simulated invitation, search, settings and reset", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try Live Demo" }).click();
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible(
    { timeout: 60000 },
  );
  await page.getByRole("link", { name: "Customers", exact: true }).click();
  await page.getByRole("button", { name: "New customer", exact: true }).click();
  await page.getByLabel("Contact name").fill("Jules Porter");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("jules@fictional.example");
  await page.getByLabel("Company", { exact: true }).fill("Fictional Atlas Co");
  await page
    .getByRole("button", { name: "Create customer", exact: true })
    .click();
  await expect(
    page.getByText("Fictional Atlas Co", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Invoices", exact: true }).click();
  await page.getByRole("button", { name: "New invoice", exact: true }).click();
  await page.getByLabel("Invoice number").fill("INV-PORTFOLIO-001");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Portal implementation milestone");
  await page
    .getByLabel("Customer", { exact: true })
    .selectOption({ label: "Fictional Atlas Co" });
  await page.getByLabel("Amount (USD)").fill("1250.25");
  await page
    .getByRole("button", { name: "Create invoice", exact: true })
    .click();
  await expect(
    page.getByText("INV-PORTFOLIO-001", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  await page.getByRole("button", { name: "New task", exact: true }).click();
  await page.getByLabel("Task title").fill("Portfolio review");
  await page
    .getByLabel("Project", { exact: true })
    .selectOption({ label: "Client portal redesign" });
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await expect(
    page.getByText("Portfolio review", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Edit Portfolio review", exact: true })
    .click();
  await page.getByLabel("Status", { exact: true }).selectOption("done");
  await page.getByRole("button", { name: "Save task", exact: true }).click();
  await expect(
    page
      .getByRole("row")
      .filter({ hasText: "Portfolio review" })
      .getByText("done", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Subscription", exact: true }).click();
  await page.getByRole("button", { name: "Choose Professional" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Current plan" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Team members", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite member", exact: true })
    .click();
  await page.getByLabel("Name", { exact: true }).fill("Jordan Shaw");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("jordan@fictional.example");
  await page.getByRole("button", { name: "Send simulated invitation" }).click();
  await page.getByRole("button", { name: /Simulated inbox/ }).click();
  await page
    .locator(".invite-card")
    .filter({ hasText: "Jordan Shaw" })
    .getByRole("button", { name: "Simulate acceptance" })
    .click();
  await expect(
    page
      .locator(".invite-card")
      .filter({ hasText: "Jordan Shaw" })
      .getByText("accepted", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Search anything/ }).click();
  await page.getByLabel("Command search").fill("Fictional Atlas");
  await page.getByRole("link", { name: /Jules Porter/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Jules Porter" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Open notifications" }).click();
  await expect(
    page.getByRole("dialog", { name: "Notification centre" }),
  ).toBeVisible();
  await page.locator(".notification-list > button").first().click();
  await expect(page.locator(".notification-list > button").first()).toHaveClass(
    "read",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByLabel("Display name").fill("Alex Taylor");
  await page.getByRole("button", { name: "Update profile" }).click();
  await expect(page.getByText("Settings saved", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Reports", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Customer revenue" }),
  ).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Fictional Atlas Co" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Reset demo data" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Try Live Demo" }),
  ).toBeVisible();
});
test("visitor journey: project, tenant isolation, role restrictions, upgrade and private files", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try Live Demo" }).click();
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible(
    { timeout: 60000 },
  );
  await page.getByRole("button", { name: "New project", exact: true }).click();
  await page
    .getByLabel("Name", { exact: true })
    .fill("Portfolio isolation project");
  await page
    .getByRole("button", { name: "Create project", exact: true })
    .click();
  await expect(
    page.getByText("project created", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: /^Projects/ }).click();
  await page.getByLabel("Search projects").fill("Portfolio isolation");
  await expect(
    page.getByText("Portfolio isolation project", { exact: true }),
  ).toBeVisible();
  const identity = await page.evaluate(async () => {
    const me = await (await fetch("/api/auth/me")).json();
    const projects = await (
      await fetch("/api/projects?q=Portfolio%20isolation")
    ).json();
    return {
      apex: me.organizationId,
      vertex: me.organizations.find((o: any) => o.slug === "vertex")._id,
      project: projects.items[0]._id,
    };
  });
  await page.getByRole("button", { name: /Apex Technologies.*plan/ }).click();
  await page
    .getByRole("button", { name: "Vertex Consulting", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Vertex Consulting.*plan/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Welcome back/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: /^Security lab/ }).click();
  await page
    .getByLabel("Record’s original organization")
    .selectOption(identity.apex);
  await page.getByLabel("Project record ID").fill(identity.project);
  await page.getByRole("button", { name: "Test access boundary" }).click();
  await expect(page.getByText("HTTP 404 · Access rejected")).toBeVisible();
  await Promise.all([
    page.waitForEvent("load"),
    page.getByLabel("Demo role").selectOption("staff"),
  ]);
  await expect(page.getByLabel("Demo role")).toHaveValue("staff");
  await page.getByRole("link", { name: /^Projects/ }).click();
  await expect(
    page.getByRole("button", { name: "New project", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText(/Your staff role has read access/)).toBeVisible();
  await Promise.all([
    page.waitForEvent("load"),
    page.getByLabel("Demo role").selectOption("owner"),
  ]);
  await expect(page.getByLabel("Demo role")).toHaveValue("owner");
  await page.getByRole("button", { name: /Vertex Consulting.*plan/ }).click();
  await page
    .getByRole("button", { name: "Apex Technologies", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Apex Technologies.*plan/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Welcome back/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Subscription", exact: true }).click();
  await page.getByRole("button", { name: "Choose Professional" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Current plan" }),
  ).toBeVisible();
  await expect(page.getByText("/ 100", { exact: false }).first()).toBeVisible();
  await page.getByRole("link", { name: "Documents", exact: true }).click();
  await page
    .getByRole("button", { name: "Upload document", exact: true })
    .click();
  await page.getByLabel("Choose document").setInputFiles({
    name: "demo-brief.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Private document uploaded by browser test."),
  });
  await page
    .getByRole("button", { name: "Upload document", exact: true })
    .last()
    .click();
  await expect(page.getByText("demo-brief.txt", { exact: true })).toBeVisible();
  await page.screenshot({
    path: ".demo/documents-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Welcome back/ }),
  ).toBeVisible();
  await expect(page.locator(".recharts-area-curve")).toBeVisible();
  await expect(page.locator(".recharts-pie-sector")).toHaveCount(3);
  await expect(page.getByText("document created", { exact: true })).toBeHidden({
    timeout: 10000,
  });
  await page.screenshot({
    path: ".demo/dashboard-desktop.png",
    fullPage: true,
  });
});
test("mobile: accessible navigation, workspace switcher and no horizontal page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Try Live Demo" }).click();
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible(
    { timeout: 60000 },
  );
  await page.screenshot({ path: ".demo/dashboard-mobile.png", fullPage: true });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Customers", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Customers", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Search customers")).toBeVisible();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
