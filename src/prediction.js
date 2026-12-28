
const { validatePipeline } = require("./validator");

const SUPPORTED_POLICIES = ["FIFO", "SJF", "CRITICAL_PATH"];

const MIN_SIMILARITY = 0.65;
const MAX_MATCHES = 5;

const SIMILARITY_WEIGHTS = {
    duration: 0.35,
    topology: 0.40,
    dependencyProfile: 0.15,
    totalDuration: 0.05,
    dependencyCount: 0.05
};

function getTotalDuration(jobs) {
    return jobs.reduce((total, job) => total + job.duration, 0);
}

function getDependencyCount(jobs) {
    return jobs.reduce(
        (total, job) => total + (job.dependencies ?? []).length,
        0
    );
}

function getDurationProfile(jobs) {
    return jobs.map(job => job.duration).sort((a, b) => a - b);
}

function getDependencyProfile(jobs) {
    return jobs
        .map(job => (job.dependencies ?? []).length)
        .sort((a, b) => a - b);
}

function calculateValueSimilarity(a, b) {
    const maximum = Math.max(Math.abs(a), Math.abs(b), 1);
    return Math.max(0, 1 - Math.abs(a - b) / maximum);
}

function calculateProfileSimilarity(profileA, profileB) {
    if (profileA.length !== profileB.length) {
        return 0;
    }

    if (profileA.length === 0) {
        return 1;
    }

    const similarities = profileA.map((value, index) =>
        calculateValueSimilarity(value, profileB[index])
    );

    return similarities.reduce((sum, value) => sum + value, 0)
        / similarities.length;
}

// Build a directed graph using job indices rather than job IDs.
function buildGraph(jobs) {
    const indexById = new Map(
        jobs.map((job, index) => [job.id, index])
    );

    const adjacency = jobs.map(() => new Set());

    for (let i = 0; i < jobs.length; i++) {
        for (const dependencyId of jobs[i].dependencies ?? []) {
            const dependencyIndex = indexById.get(dependencyId);

            if (
                dependencyIndex === undefined ||
                dependencyIndex === i
            ) {
                return null;
            }

            adjacency[dependencyIndex].add(i);
        }
    }

    return adjacency;
}

// Exact directed graph isomorphism using backtracking.
// Job IDs do not affect the comparison.
function areGraphsIsomorphic(graphA, graphB) {
    const n = graphA.length;

    if (n !== graphB.length) {
        return false;
    }

    const degreesA = graphA.map((children, index) => ({
        inDegree: graphA.filter(edges => edges.has(index)).length,
        outDegree: children.size
    }));

    const degreesB = graphB.map((children, index) => ({
        inDegree: graphB.filter(edges => edges.has(index)).length,
        outDegree: children.size
    }));

    const candidates = Array.from({ length: n }, (_, index) =>
        graphB.map((_, candidate) => candidate).filter(candidate =>
            degreesA[index].inDegree === degreesB[candidate].inDegree &&
            degreesA[index].outDegree === degreesB[candidate].outDegree
        )
    );

    if (candidates.some(list => list.length === 0)) {
        return false;
    }

    const mapping = Array(n).fill(-1);
    const used = Array(n).fill(false);

    function hasMatchingEdges(nodeA, nodeB) {
        for (let otherA = 0; otherA < n; otherA++) {
            const otherB = mapping[otherA];

            if (otherB === -1) {
                continue;
            }

            if (
                graphA[nodeA].has(otherA) !==
                graphB[nodeB].has(otherB)
            ) {
                return false;
            }

            if (
                graphA[otherA].has(nodeA) !==
                graphB[otherB].has(nodeB)
            ) {
                return false;
            }
        }

        return true;
    }

    function search(mappedCount) {
        if (mappedCount === n) {
            return true;
        }

        let selectedNode = -1;
        let smallestCandidateCount = Infinity;

        for (let node = 0; node < n; node++) {
            if (mapping[node] !== -1) {
                continue;
            }

            const available = candidates[node].filter(candidate =>
                !used[candidate] &&
                hasMatchingEdges(node, candidate)
            );

            if (available.length < smallestCandidateCount) {
                smallestCandidateCount = available.length;
                selectedNode = node;
            }
        }

        if (selectedNode === -1 || smallestCandidateCount === 0) {
            return false;
        }

        for (const candidate of candidates[selectedNode]) {
            if (
                used[candidate] ||
                !hasMatchingEdges(selectedNode, candidate)
            ) {
                continue;
            }

            mapping[selectedNode] = candidate;
            used[candidate] = true;

            if (search(mappedCount + 1)) {
                return true;
            }

            mapping[selectedNode] = -1;
            used[candidate] = false;
        }

        return false;
    }

    return search(0);
}

// Exact topology match receives 1.
// Different topologies receive a partial score based on graph degree profiles.
function calculateTopologySimilarity(jobsA, jobsB) {
    if (jobsA.length !== jobsB.length) {
        return 0;
    }

    const graphA = buildGraph(jobsA);
    const graphB = buildGraph(jobsB);

    if (!graphA || !graphB) {
        return 0;
    }

    if (areGraphsIsomorphic(graphA, graphB)) {
        return 1;
    }

    const getDegreeProfile = graph => graph.map((children, index) => ({
        inDegree: graph.filter(edges => edges.has(index)).length,
        outDegree: children.size
    })).sort((a, b) =>
        a.inDegree - b.inDegree ||
        a.outDegree - b.outDegree
    );

    const profileA = getDegreeProfile(graphA);
    const profileB = getDegreeProfile(graphB);

    const degreeSimilarities = profileA.map((degree, index) => {
        const incoming = calculateValueSimilarity(
            degree.inDegree,
            profileB[index].inDegree
        );

        const outgoing = calculateValueSimilarity(
            degree.outDegree,
            profileB[index].outDegree
        );

        return (incoming + outgoing) / 2;
    });

    const degreeSimilarity = degreeSimilarities.reduce(
        (sum, value) => sum + value,
        0
    ) / degreeSimilarities.length;

    return degreeSimilarity * 0.5;
}

function calculateSimilarity(currentJobs, historicalJobs) {
    if (
        !Array.isArray(currentJobs) ||
        !Array.isArray(historicalJobs) ||
        currentJobs.length === 0 ||
        currentJobs.length !== historicalJobs.length
    ) {
        return 0;
    }

    if (
        !validatePipeline(currentJobs, 1).valid ||
        !validatePipeline(historicalJobs, 1).valid
    ) {
        return 0;
    }

    const durationSimilarity = calculateProfileSimilarity(
        getDurationProfile(currentJobs),
        getDurationProfile(historicalJobs)
    );

    const dependencySimilarity = calculateProfileSimilarity(
        getDependencyProfile(currentJobs),
        getDependencyProfile(historicalJobs)
    );

    const topologySimilarity = calculateTopologySimilarity(
        currentJobs,
        historicalJobs
    );

    const totalDurationSimilarity = calculateValueSimilarity(
        getTotalDuration(currentJobs),
        getTotalDuration(historicalJobs)
    );

    const dependencyCountSimilarity = calculateValueSimilarity(
        getDependencyCount(currentJobs),
        getDependencyCount(historicalJobs)
    );

    return (
        durationSimilarity * SIMILARITY_WEIGHTS.duration +
        topologySimilarity * SIMILARITY_WEIGHTS.topology +
        dependencySimilarity * SIMILARITY_WEIGHTS.dependencyProfile +
        totalDurationSimilarity * SIMILARITY_WEIGHTS.totalDuration +
        dependencyCountSimilarity * SIMILARITY_WEIGHTS.dependencyCount
    );
}

function predictMakespan(
    currentJobs,
    workerCount,
    policy,
    historicalRecords
) {
    const validation = validatePipeline(currentJobs, workerCount);

    if (!validation.valid) {
        throw new Error(validation.error);
    }

    if (!SUPPORTED_POLICIES.includes(policy)) {
        throw new Error(`Unsupported scheduling policy: ${policy}`);
    }

    if (!Array.isArray(historicalRecords)) {
        throw new Error("Historical records must be an array");
    }

    const eligibleRecords = historicalRecords.filter(record => (
        record &&
        record.policy === policy &&
        record.workerCount === workerCount &&
        Array.isArray(record.jobs) &&
        typeof record.result?.makespan === "number" &&
        Number.isFinite(record.result.makespan) &&
        record.result.makespan >= 0
    ));

    const matches = eligibleRecords
        .map(record => ({
            makespan: record.result.makespan,
            similarity: calculateSimilarity(currentJobs, record.jobs),
            createdAt: record.createdAt ?? null
        }))
        .filter(record => record.similarity >= MIN_SIMILARITY)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, MAX_MATCHES);

    if (matches.length === 0) {
        return {
            success: true,
            predictionAvailable: false,
            predictedMakespan: null,
            confidence: "INSUFFICIENT_DATA",
            matchedRecords: 0,
            reason:
                "No sufficiently similar historical executions were found. " +
                "Run more simulations to build prediction history."
        };
    }

    const totalWeight = matches.reduce(
        (sum, record) => sum + record.similarity,
        0
    );

    const weightedMakespan = matches.reduce(
        (sum, record) =>
            sum + record.makespan * record.similarity,
        0
    );

    const predictedMakespan = Number(
        (weightedMakespan / totalWeight).toFixed(2)
    );

    const averageSimilarity = matches.reduce(
        (sum, record) => sum + record.similarity,
        0
    ) / matches.length;

    let confidence = "LOW";

    if (matches.length >= 5 && averageSimilarity >= 0.85) {
        confidence = "HIGH";
    } else if (matches.length >= 3 && averageSimilarity >= 0.75) {
        confidence = "MEDIUM";
    }

    return {
        success: true,
        predictionAvailable: true,
        predictedMakespan,
        confidence,
        matchedRecords: matches.length,
        averageSimilarity: Number(
            (averageSimilarity * 100).toFixed(2)
        ),
        policy,
        workerCount,
        reason:
            `Estimated using ${matches.length} similar historical ` +
            `execution(s) with the same scheduling policy and worker count.`,
        matches
    };
}

module.exports = {
    predictMakespan,
    calculateSimilarity
};

