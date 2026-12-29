
const test = require("node:test");
const assert = require("node:assert/strict");

const { simulate } = require("../src/scheduler");

// 1. CRITICAL_PATH scheduling
test("schedules jobs correctly using CRITICAL_PATH policy", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] },
        { id: "C", duration: 2, dependencies: [] }
    ];

    const result = simulate(jobs, 2, "CRITICAL_PATH");

    assert.equal(result.makespan, 8);

    assert.deepStrictEqual(
        result.schedule.map(job => ({
            jobId: job.jobId,
            workerId: job.workerId,
            start: job.start,
            finish: job.finish,
            waitingTime: job.waitingTime
        })),
        [
            {
                jobId: "A",
                workerId: 1,
                start: 0,
                finish: 3,
                waitingTime: 0
            },
            {
                jobId: "C",
                workerId: 2,
                start: 0,
                finish: 2,
                waitingTime: 0
            },
            {
                jobId: "B",
                workerId: 1,
                start: 3,
                finish: 8,
                waitingTime: 0
            }
        ]
    );

    assert.equal(result.workerUtilization, 62.5);
    assert.equal(result.totalQueueWaitingTime, 0);
    assert.equal(result.averageQueueWaitingTime, 0);
});

// 2. Circular dependency handling
test("throws an error when scheduling a cyclic pipeline", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: ["B"] },
        { id: "B", duration: 2, dependencies: ["A"] }
    ];

    assert.throws(
        () => simulate(jobs, 2),
        {
            message: "Pipeline contains a dependency cycle"
        }
    );
});

// 3. Reject unsupported scheduling policies
test("rejects unsupported scheduling policies", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] }
    ];

    assert.throws(
        () => simulate(jobs, 2, "INVALID"),
        {
            message: "Unsupported scheduling policy: INVALID"
        }
    );
});

// 4. FIFO ready-queue ordering
test("FIFO schedules jobs in the order they enter the ready queue", () => {
    const jobs = [
        { id: "A", duration: 2, dependencies: [] },
        { id: "B", duration: 8, dependencies: ["A"] },
        { id: "C", duration: 7, dependencies: [] },
        { id: "D", duration: 1, dependencies: [] },
        { id: "E", duration: 1, dependencies: [] }
    ];

    const result = simulate(jobs, 2, "FIFO");

    assert.deepStrictEqual(
        result.schedule.map(job => job.jobId),
        ["A", "C", "D", "E", "B"]
    );

    assert.equal(result.makespan, 12);
    assert.equal(result.workerUtilization, 79.17);
    assert.equal(result.totalQueueWaitingTime, 7);
    assert.equal(result.averageQueueWaitingTime, 1.4);
});

// 5. Policy comparison
test("compares FIFO, SJF and CRITICAL_PATH scheduling policies", () => {
    const jobs = [
        { id: "A", duration: 2, dependencies: [] },
        { id: "B", duration: 8, dependencies: ["A"] },
        { id: "C", duration: 7, dependencies: [] },
        { id: "D", duration: 1, dependencies: [] },
        { id: "E", duration: 1, dependencies: [] }
    ];

    const expectedResults = {
        FIFO: {
            makespan: 12,
            workerUtilization: 79.17,
            totalQueueWaitingTime: 7,
            averageQueueWaitingTime: 1.4,
            jobOrder: ["A", "C", "D", "E", "B"],
            waitingTimes: [0, 0, 2, 3, 2]
        },

        SJF: {
            makespan: 11,
            workerUtilization: 86.36,
            totalQueueWaitingTime: 2,
            averageQueueWaitingTime: 0.4,
            jobOrder: ["D", "E", "A", "C", "B"],
            waitingTimes: [0, 0, 1, 1, 0]
        },

        CRITICAL_PATH: {
            makespan: 10,
            workerUtilization: 95,
            totalQueueWaitingTime: 15,
            averageQueueWaitingTime: 3,
            jobOrder: ["A", "C", "B", "D", "E"],
            waitingTimes: [0, 0, 0, 7, 8]
        }
    };

    const policies = ["FIFO", "SJF", "CRITICAL_PATH"];

    for (const policy of policies) {
        const result = simulate(jobs, 2, policy);
        const expected = expectedResults[policy];

        assert.equal(
            result.makespan,
            expected.makespan,
            `${policy}: incorrect makespan`
        );

        assert.equal(
            result.workerUtilization,
            expected.workerUtilization,
            `${policy}: incorrect worker utilization`
        );

        assert.equal(
            result.totalQueueWaitingTime,
            expected.totalQueueWaitingTime,
            `${policy}: incorrect total queue waiting time`
        );

        assert.equal(
            result.averageQueueWaitingTime,
            expected.averageQueueWaitingTime,
            `${policy}: incorrect average queue waiting time`
        );

        assert.deepStrictEqual(
            result.schedule.map(job => job.jobId),
            expected.jobOrder,
            `${policy}: incorrect scheduling order`
        );

        assert.deepStrictEqual(
            result.schedule.map(job => job.waitingTime),
            expected.waitingTimes,
            `${policy}: incorrect per-job waiting times`
        );
    }
});

// 6. Verify schedule timing and worker assignment
test("assigns jobs to workers without overlapping executions", () => {
    const jobs = [
        { id: "A", duration: 3, dependencies: [] },
        { id: "B", duration: 5, dependencies: ["A"] },
        { id: "C", duration: 2, dependencies: [] }
    ];

    const result = simulate(jobs, 2, "FIFO");

    for (const job of result.schedule) {
        assert.equal(
            job.finish - job.start,
            job.duration,
            `Incorrect execution duration for ${job.jobId}`
        );
    }

    for (let workerId = 1; workerId <= 2; workerId++) {
        const workerJobs = result.schedule
            .filter(job => job.workerId === workerId)
            .sort((a, b) => a.start - b.start);

        for (let i = 1; i < workerJobs.length; i++) {
            assert.ok(
                workerJobs[i].start >= workerJobs[i - 1].finish,
                `Overlapping jobs on Worker ${workerId}`
            );
        }
    }
});
