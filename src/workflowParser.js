
const YAML = require('yaml');

const DEFAULT_DURATION = 1;

function detectDependencyCycle(jobs) {
    const dependencyMap = new Map(
        jobs.map((job) => [job.id, job.dependencies])
    );

    const visiting = new Set();
    const visited = new Set();

    function hasCycle(jobId) {
        if (visiting.has(jobId)) {
            return true;
        }

        if (visited.has(jobId)) {
            return false;
        }

        visiting.add(jobId);

        for (const dependency of dependencyMap.get(jobId) ?? []) {
            if (hasCycle(dependency)) {
                return true;
            }
        }

        visiting.delete(jobId);
        visited.add(jobId);

        return false;
    }

    for (const job of jobs) {
        if (hasCycle(job.id)) {
            return true;
        }
    }

    return false;
}

function parseGitHubWorkflow(workflowText, options = {}) {
    if (typeof workflowText !== 'string' || !workflowText.trim()) {
        throw new Error('Workflow content cannot be empty.');
    }

    let workflow;

    try {
        workflow = YAML.parse(workflowText);
    } catch (error) {
        throw new Error(`Invalid YAML: ${error.message}`);
    }

    if (!workflow || typeof workflow !== 'object' || Array.isArray(workflow)) {
        throw new Error('Workflow must contain a valid YAML object.');
    }

    if (
        !workflow.jobs ||
        typeof workflow.jobs !== 'object' ||
        Array.isArray(workflow.jobs) ||
        Object.keys(workflow.jobs).length === 0
    ) {
        throw new Error('Workflow must contain a non-empty jobs section.');
    }

    const defaultDuration = options.defaultDuration ?? DEFAULT_DURATION;

    if (
        typeof defaultDuration !== 'number' ||
        !Number.isFinite(defaultDuration) ||
        defaultDuration <= 0
    ) {
        throw new Error('Default duration must be a positive finite number.');
    }

    const jobs = [];
    const warnings = [];
    const jobIds = Object.keys(workflow.jobs);

    for (const jobId of jobIds) {
        const job = workflow.jobs[jobId];

        if (!job || typeof job !== 'object' || Array.isArray(job)) {
            throw new Error(`Job "${jobId}" must be a valid object.`);
        }

        let dependencies = [];

        if (job.needs !== undefined) {
            if (
                typeof job.needs === 'string' &&
                job.needs.trim().length > 0
            ) {
                dependencies = [job.needs];
            } else if (
                Array.isArray(job.needs) &&
                job.needs.every(
                    (dependency) =>
                        typeof dependency === 'string' &&
                        dependency.trim().length > 0
                )
            ) {
                dependencies = job.needs;
            } else {
                throw new Error(
                    `Job "${jobId}" has an invalid needs declaration.`
                );
            }
        }

        if (dependencies.includes(jobId)) {
            throw new Error(`Job "${jobId}" cannot depend on itself.`);
        }

        for (const dependency of dependencies) {
            if (!jobIds.includes(dependency)) {
                throw new Error(
                    `Job "${jobId}" depends on unknown job "${dependency}".`
                );
            }
        }

        if (new Set(dependencies).size !== dependencies.length) {
            throw new Error(
                `Job "${jobId}" contains duplicate dependencies.`
            );
        }

        if (job.strategy?.matrix) {
            warnings.push(
                `Job "${jobId}" uses a matrix strategy. Matrix expansion is not supported; it will be treated as one job.`
            );
        }

        if (typeof job.uses === 'string') {
            warnings.push(
                `Job "${jobId}" uses a reusable workflow. Its internal jobs will not be expanded.`
            );
        }

        if (job.if !== undefined) {
            warnings.push(
                `Job "${jobId}" has a condition. Conditional execution is not simulated.`
            );
        }

        jobs.push({
            id: jobId,
            duration: defaultDuration,
            dependencies,
            metadata: {
                runsOn: job['runs-on'] ?? null,
                stepCount: Array.isArray(job.steps)
                    ? job.steps.length
                    : 0
            }
        });
    }

    if (detectDependencyCycle(jobs)) {
        throw new Error(
            'Workflow contains a circular job dependency.'
        );
    }

    return {
        workflowName:
            typeof workflow.name === 'string'
                ? workflow.name
                : 'Imported GitHub Actions Workflow',
        jobs,
        warnings,
        durationSource: 'default'
    };
}

module.exports = {
    parseGitHubWorkflow,
    detectDependencyCycle,
    DEFAULT_DURATION
};
