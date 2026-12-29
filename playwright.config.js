
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
    testDir: "./e2e",

    fullyParallel: false,

    reporter: "list",

    use: {
        baseURL: "http://localhost:5173",
        browserName: "chromium",
        headless: true,
        screenshot: "only-on-failure",
        trace: "retain-on-failure"
    },

    webServer: [
        {
            command: "node src/server.js",
            url: "http://localhost:3000",
            reuseExistingServer: !process.env.CI,
            timeout: 30000
        },
        {
            command: "npm run dev -- --host 127.0.0.1",
            cwd: "./client",
            url: "http://127.0.0.1:5173",
            reuseExistingServer: !process.env.CI,
            timeout: 30000
        }
    ]
});
