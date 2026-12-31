
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");

const { before, after } = test;
const { app } = require("../src/server");

// Establish MongoDB connection before running API tests.
before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
});

// Close MongoDB connection after all API tests finish.
after(async () => {
    await mongoose.disconnect();
});

test("GET /api/health returns the API status", async () => {
    const response = await request(app).get("/api/health");

    assert.equal(response.status, 200);
    assert.deepStrictEqual(response.body, {
        message: "DevFlow API is running",
        status: "running"
    });
});

test("GET / serves the React production application", async () => {
    const response = await request(app).get("/");

    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /text\/html/);
    assert.match(response.text, /<div id="root">/);
});

test("POST /api/simulate rejects an invalid pipeline", async () => {
    const response = await request(app)
        .post("/api/simulate")
        .send({
            jobs: [],
            workerCount: 2,
            policy: "FIFO"
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Pipeline must contain at least one job"
    );
});

test("POST /api/worker-analysis compares different worker counts", async () => {
    const response = await request(app)
        .post("/api/worker-analysis")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] },
                { id: "B", duration: 5, dependencies: ["A"] },
                { id: "C", duration: 2, dependencies: [] }
            ],
            workerCounts: [1, 2],
            policy: "FIFO"
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.policy, "FIFO");
    assert.equal(response.body.bestMakespan, 8);
    assert.deepStrictEqual(response.body.bestWorkerCounts, [2]);
    assert.equal(response.body.recommendedWorkerCount, 2);

    assert.deepStrictEqual(
        response.body.results.map(result => result.makespan),
        [10, 8]
    );
});

test("POST /api/worker-analysis rejects duplicate worker counts", async () => {
    const response = await request(app)
        .post("/api/worker-analysis")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] }
            ],
            workerCounts: [1, 1]
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Worker counts must not contain duplicates."
    );
});

test("POST /api/worker-analysis rejects invalid worker counts", async () => {
    const response = await request(app)
        .post("/api/worker-analysis")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] }
            ],
            workerCounts: [0]
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Each worker count must be a positive integer between 1 and 20."
    );
});

test("POST /api/critical-path calculates the critical path correctly", async () => {
    const response = await request(app)
        .post("/api/critical-path")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] },
                { id: "B", duration: 5, dependencies: ["A"] },
                { id: "C", duration: 2, dependencies: ["A"] }
            ]
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.projectDuration, 8);
    assert.deepStrictEqual(response.body.criticalJobs, ["A", "B"]);

    assert.deepStrictEqual(response.body.jobAnalysis, [
        {
            jobId: "A",
            duration: 3,
            earliestStart: 0,
            earliestFinish: 3,
            latestStart: 0,
            latestFinish: 3,
            slack: 0,
            isCritical: true
        },
        {
            jobId: "B",
            duration: 5,
            earliestStart: 3,
            earliestFinish: 8,
            latestStart: 3,
            latestFinish: 8,
            slack: 0,
            isCritical: true
        },
        {
            jobId: "C",
            duration: 2,
            earliestStart: 3,
            earliestFinish: 5,
            latestStart: 6,
            latestFinish: 8,
            slack: 3,
            isCritical: false
        }
    ]);
});

test("POST /api/critical-path rejects a cyclic pipeline", async () => {
    const response = await request(app)
        .post("/api/critical-path")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: ["B"] },
                { id: "B", duration: 2, dependencies: ["A"] }
            ]
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Pipeline contains a dependency cycle"
    );
});

test("POST /api/compare rejects an invalid pipeline", async () => {
    const response = await request(app)
        .post("/api/compare")
        .send({
            jobs: [],
            workerCount: 2
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Pipeline must contain at least one job"
    );
});

test("POST /api/recommend-policy rejects an invalid pipeline", async () => {
    const response = await request(app)
        .post("/api/recommend-policy")
        .send({
            jobs: [],
            workerCount: 2
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Pipeline must contain at least one job"
    );
});

test("POST /api/compare compares all scheduling policies", async () => {
    const response = await request(app)
        .post("/api/compare")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] },
                { id: "B", duration: 5, dependencies: ["A"] },
                { id: "C", duration: 2, dependencies: [] }
            ],
            workerCount: 2
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.comparisons.length, 3);

    assert.deepStrictEqual(
        response.body.comparisons.map(result => result.policy),
        ["FIFO", "SJF", "CRITICAL_PATH"]
    );

    assert.equal(response.body.bestMakespan, 8);

    assert.deepStrictEqual(
        response.body.bestPolicies,
        ["FIFO", "SJF", "CRITICAL_PATH"]
    );
});

test("POST /api/recommend-policy recommends a scheduling policy", async () => {
    const response = await request(app)
        .post("/api/recommend-policy")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] },
                { id: "B", duration: 5, dependencies: ["A"] },
                { id: "C", duration: 2, dependencies: ["A"] }
            ],
            workerCount: 2
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.recommendation);
    assert.equal(response.body.recommendation.policy, "FIFO");
    assert.equal(response.body.bestMakespan, 8);

    assert.deepStrictEqual(response.body.bestPolicies, [
        "FIFO",
        "SJF",
        "CRITICAL_PATH"
    ]);
});

test("POST /api/simulate executes and saves a valid pipeline", async () => {
    const response = await request(app)
        .post("/api/simulate")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] },
                { id: "B", duration: 5, dependencies: ["A"] },
                { id: "C", duration: 2, dependencies: ["A"] }
            ],
            workerCount: 2,
            policy: "FIFO"
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
});

test("GET /api/history retrieves simulation history", async () => {
    const response = await request(app).get("/api/history");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
});

test("POST /api/predict-makespan predicts using historical data", async () => {
    const response = await request(app)
        .post("/api/predict-makespan")
        .send({
            jobs: [
                { id: "A", duration: 3, dependencies: [] },
                { id: "B", duration: 5, dependencies: ["A"] },
                { id: "C", duration: 2, dependencies: ["A"] }
            ],
            workerCount: 2,
            policy: "FIFO"
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
});

test("POST /api/github-actions/parse parses a valid workflow", async () => {
    const response = await request(app)
        .post("/api/github-actions/parse")
        .send({
            workflowText: `
name: CI Pipeline

on:
  push:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Build
        run: npm run build

  test:
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Test
        run: npm test
`
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.workflowName, "CI Pipeline");
    assert.equal(response.body.jobs.length, 2);

    assert.deepStrictEqual(
        response.body.jobs.map(job => job.id),
        ["build", "test"]
    );

    assert.deepStrictEqual(
        response.body.jobs[1].dependencies,
        ["build"]
    );

    assert.equal(response.body.jobs[0].metadata.runsOn, "ubuntu-latest");
    assert.equal(response.body.jobs[0].metadata.stepCount, 2);
    assert.equal(response.body.jobs[0].duration, 1);
});

test("POST /api/github-actions/parse supports custom duration", async () => {
    const response = await request(app)
        .post("/api/github-actions/parse")
        .send({
            workflowText: `
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: npm run build
`,
            defaultDuration: 5
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.jobs[0].duration, 5);
});

test("POST /api/github-actions/parse rejects invalid YAML", async () => {
    const response = await request(app)
        .post("/api/github-actions/parse")
        .send({
            workflowText: `
jobs:
  build:
    steps:
      - run: npm run build
      invalid yaml
`
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.match(response.body.error, /Invalid YAML/);
});

test("POST /api/github-actions/parse rejects missing workflow content", async () => {
    const response = await request(app)
        .post("/api/github-actions/parse")
        .send({});

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(
        response.body.error,
        "Workflow content cannot be empty."
    );
});

test("POST /api/github-actions/parse rejects workflows without jobs", async () => {
    const response = await request(app)
        .post("/api/github-actions/parse")
        .send({
            workflowText: `
name: Empty Workflow
on: push
`
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.match(response.body.error, /jobs section/);
});
