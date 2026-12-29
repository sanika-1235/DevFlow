
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    validateUniqueIds,
    validateDurations,
    validateDependencies,
    hasCycle,
    validatePipeline
} = require("../src/validator");

const { buildDependencyGraph } = require("../src/graph");

// 1. Unique job ID validation
test("accepts jobs with unique IDs", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] }
    ];

    assert.deepStrictEqual(validateUniqueIds(jobs), { valid: true });
});

test("rejects duplicate job IDs", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "A", duration: 2, dependencies: [] }
    ];

    assert.deepStrictEqual(validateUniqueIds(jobs), {
        valid: false,
        error: "Duplicate job ID: A"
    });
});

// 2. Duration validation
test("accepts valid positive durations", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] }
    ];

    assert.deepStrictEqual(validateDurations(jobs), { valid: true });
});

test("rejects zero duration", () => {
    const jobs = [
        { id: "A", duration: 0, dependencies: [] }
    ];

    assert.deepStrictEqual(validateDurations(jobs), {
        valid: false,
        error: "Invalid duration for job: A"
    });
});

test("rejects negative duration", () => {
    const jobs = [
        { id: "A", duration: -5, dependencies: [] }
    ];

    assert.deepStrictEqual(validateDurations(jobs), {
        valid: false,
        error: "Invalid duration for job: A"
    });
});

test("rejects non-finite duration", () => {
    const jobs = [
        { id: "A", duration: Infinity, dependencies: [] }
    ];

    assert.deepStrictEqual(validateDurations(jobs), {
        valid: false,
        error: "Invalid duration for job: A"
    });
});

// 3. Dependency validation
test("accepts valid job dependencies", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] }
    ];

    assert.deepStrictEqual(validateDependencies(jobs), {
        valid: true
    });
});

test("rejects missing dependencies", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: ["X"] }
    ];

    assert.deepStrictEqual(validateDependencies(jobs), {
        valid: false,
        error: "Job A depends on missing job: X"
    });
});

// 4. Cycle detection
test("identifies a dependency cycle", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: ["B"] },
        { id: "B", duration: 2, dependencies: ["A"] }
    ];

    assert.equal(hasCycle(jobs), true);
});

test("identifies a valid acyclic dependency graph", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] },
        { id: "C", duration: 2, dependencies: ["A"] },
        { id: "D", duration: 4, dependencies: ["B", "C"] }
    ];

    assert.equal(hasCycle(jobs), false);
});

// 5. Complete pipeline validation
test("accepts a valid pipeline", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: true
    });
});

test("rejects an empty pipeline", () => {
    assert.deepStrictEqual(validatePipeline([], 2), {
        valid: false,
        error: "Pipeline must contain at least one job"
    });
});

test("rejects invalid worker count", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 0), {
        valid: false,
        error: "Worker count must be a positive integer"
    });
});

test("rejects duplicate job IDs in a pipeline", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "A", duration: 2, dependencies: [] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Duplicate job ID: A"
    });
});

test("rejects invalid duration in a pipeline", () => {
    const jobs = [
        { id: "A", duration: 0, dependencies: [] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Invalid duration for job: A"
    });
});

test("rejects missing dependency in a pipeline", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: ["X"] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Job A depends on missing job: X"
    });
});

test("rejects a cyclic pipeline", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: ["B"] },
        { id: "B", duration: 2, dependencies: ["A"] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Pipeline contains a dependency cycle"
    });
});

// 6. Additional ID and dependency input validation
test("rejects whitespace-only job IDs", () => {
    const jobs = [
        { id: "   ", duration: 3, dependencies: [] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Every job must have a non-empty string ID"
    });
});

test("rejects invalid dependency format", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: "B" }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Invalid dependencies for job: A"
    });
});

// 7. Dependency graph construction
test("builds the correct dependency graph", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] },
        { id: "C", duration: 2, dependencies: ["A"] },
        { id: "D", duration: 4, dependencies: ["B", "C"] }
    ];

    const graph = buildDependencyGraph(jobs);

    assert.deepStrictEqual(
        [...graph.entries()],
        [
            ["A", ["B", "C"]],
            ["B", ["D"]],
            ["C", ["D"]],
            ["D", []]
        ]
    );
});

// 8. Additional validation edge cases

test("rejects duplicate dependencies", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A", "A"] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: false,
        error: "Job B has duplicate dependency: A"
    });
});

test("accepts floating-point durations", () => {
    const jobs = [
        { id: "A", duration: 2.5, dependencies: [] },
        { id: "B", duration: 1.75, dependencies: ["A"] }
    ];

    assert.deepStrictEqual(validatePipeline(jobs, 2), {
        valid: true
    });
});