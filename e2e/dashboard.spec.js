
const { test, expect } = require("@playwright/test");

test.describe("DevFlow Dashboard", () => {

    test("should load the dashboard successfully", async ({ page }) => {
        await page.goto("/");

        await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
        await expect(page.getByRole("heading", { name: /Welcome to DevFlow/ })).toBeVisible();
        await expect(page.getByRole("button", { name: /New Simulation/ })).toBeVisible();
    });

    test("should open the simulation configuration page", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();

        await expect(page.getByRole("heading", { name: "Configure Simulation" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Run Simulation" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Compare All Policies" })).toBeVisible();
    });

    test("should run a simulation and display results", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Run Simulation" }).click();

        await expect(page.getByRole("heading", { name: "Simulation Results" })).toBeVisible({ timeout: 15000 });
        await expect(page.getByRole("heading", { name: "Makespan" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Execution Schedule" })).toBeVisible();
    });

    test("should compare all scheduling policies", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Compare All Policies" }).click();

        await expect(page.getByText("FIFO", { exact: true }).first()).toBeVisible({ timeout: 15000 });
        await expect(page.getByText("SJF", { exact: true }).first()).toBeVisible();
        await expect(page.getByText("Critical Path", { exact: true }).first()).toBeVisible();
    });

    test("should recommend the best scheduling policy", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Recommend Best Policy" }).click();

        await expect(
            page.getByRole("heading", { name: "Scheduling Policy Recommendation" })
        ).toBeVisible({ timeout: 15000 });

        await expect(
            page.getByText("RECOMMENDED POLICY", { exact: true })
        ).toBeVisible();
    });

    test("should analyze the critical path", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Analyze Critical Path" }).click();

        await expect(page.getByRole("heading", { name: "Critical Path Method" }))
            .toBeVisible({ timeout: 15000 });

        await expect(
            page.getByRole("heading", { name: "Critical Path Schedule Analysis" })
        ).toBeVisible();
    });

    test("should analyze different worker counts", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Analyze Worker Counts" }).click();

        await expect(page.getByRole("heading", { name: "What-if Worker Analysis" }))
            .toBeVisible({ timeout: 15000 });

        await expect(
            page.getByRole("heading", { name: "Worker Count Comparison" })
        ).toBeVisible();
    });

    test("should predict execution time", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Predict Execution Time" }).click();

        await expect(
            page.getByRole("heading", { name: "Execution-Time Prediction" })
        ).toBeVisible({ timeout: 15000 });
    });

    test("should open simulation history", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("link", { name: "History" }).click();

        await expect(
            page.getByRole("heading", { name: "Simulation History" }).first()
        ).toBeVisible({ timeout: 15000 });

        await expect(page.getByRole("button", { name: "Refresh History" })).toBeVisible();
    });

    test("should switch to JSON Editor", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Switch to JSON Editor" }).click();

        await expect(page.locator("#jobs-json")).toBeVisible();
        await expect(
            page.getByRole("button", { name: "Switch to Visual Builder" })
        ).toBeVisible();
    });

    test("should switch back to Visual Builder", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();
        await page.getByRole("button", { name: "Switch to JSON Editor" }).click();
        await page.getByRole("button", { name: "Switch to Visual Builder" }).click();

        await expect(page.locator(".job-card")).toHaveCount(3);
        await expect(
            page.getByRole("button", { name: "+ Add Another Job" })
        ).toBeVisible();
    });

    test("should add another pipeline job", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();

        await expect(page.locator(".job-card")).toHaveCount(3);

        await page.getByRole("button", { name: "+ Add Another Job" }).click();

        await expect(page.locator(".job-card")).toHaveCount(4);
    });

    test("should reject duplicate job IDs", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();

        await page.locator(".job-card").nth(1)
            .locator('input[placeholder="e.g. A"]')
            .fill("A");

        await page.getByRole("button", { name: "Analyze Critical Path" }).click();

        await expect(page.getByRole("alert"))
            .toHaveText("Each job must have a unique Job ID.");
    });

    test("should allow changing the scheduling policy", async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: /New Simulation/ }).click();

        const sjfButton = page.getByRole("button", { name: "SJF", exact: true });
        await sjfButton.click();

        await expect(sjfButton).toHaveAttribute("aria-pressed", "true");
    });

});
