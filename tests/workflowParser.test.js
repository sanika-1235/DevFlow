
const test = require('node:test');
const assert = require('node:assert/strict');

const {
    parseGitHubWorkflow,
    DEFAULT_DURATION
} = require('../src/workflowParser');

test('parses a basic GitHub Actions workflow', () => {
    const yaml = `
name: CI Pipeline
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: npm install
  test:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: npm test
`;

    const result = parseGitHubWorkflow(yaml);

    assert.equal(result.workflowName, 'CI Pipeline');
    assert.equal(result.jobs.length, 2);
    assert.deepEqual(result.jobs[0].dependencies, []);
    assert.deepEqual(result.jobs[1].dependencies, ['build']);
    assert.equal(result.jobs[0].duration, DEFAULT_DURATION);
    assert.equal(result.jobs[0].metadata.runsOn, 'ubuntu-latest');
    assert.equal(result.jobs[0].metadata.stepCount, 1);
});

test('supports needs as an array', () => {
    const yaml = `
jobs:
  build:
    runs-on: ubuntu-latest
  lint:
    runs-on: ubuntu-latest
  test:
    needs: [build, lint]
    runs-on: ubuntu-latest
`;

    const result = parseGitHubWorkflow(yaml);

    assert.deepEqual(
        result.jobs[2].dependencies,
        ['build', 'lint']
    );
});

test('supports custom default duration', () => {
    const yaml = `
jobs:
  build:
    runs-on: ubuntu-latest
`;

    const result = parseGitHubWorkflow(yaml, {
        defaultDuration: 5
    });

    assert.equal(result.jobs[0].duration, 5);
});

test('rejects empty workflow content', () => {
    assert.throws(
        () => parseGitHubWorkflow(''),
        /cannot be empty/
    );
});

test('rejects invalid YAML', () => {
    const yaml = `
jobs:
  build:
    needs: [test
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml),
        /Invalid YAML/
    );
});

test('rejects missing jobs section', () => {
    assert.throws(
        () => parseGitHubWorkflow('name: Test'),
        /jobs section/
    );
});

test('rejects empty jobs section', () => {
    assert.throws(
        () => parseGitHubWorkflow('jobs: {}'),
        /non-empty jobs section/
    );
});

test('rejects invalid job definitions', () => {
    const yaml = `
jobs:
  build: invalid
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml),
        /must be a valid object/
    );
});

test('rejects unknown dependencies', () => {
    const yaml = `
jobs:
  build:
    needs: missing-job
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml),
        /unknown job/
    );
});

test('rejects self-dependencies', () => {
    const yaml = `
jobs:
  build:
    needs: build
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml),
        /cannot depend on itself/
    );
});

test('rejects duplicate dependencies', () => {
    const yaml = `
jobs:
  build:
    runs-on: ubuntu-latest
  test:
    needs: [build, build]
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml),
        /duplicate dependencies/
    );
});

test('rejects invalid default durations', () => {
    const yaml = `
jobs:
  build:
    runs-on: ubuntu-latest
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml, {
            defaultDuration: 0
        }),
        /positive finite number/
    );
});

test('warns about matrix strategies', () => {
    const yaml = `
jobs:
  test:
    strategy:
      matrix:
        node: [18, 20]
    runs-on: ubuntu-latest
`;

    const result = parseGitHubWorkflow(yaml);

    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /matrix strategy/);
});

test('warns about conditional jobs', () => {
    const yaml = `
jobs:
  deploy:
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
`;

    const result = parseGitHubWorkflow(yaml);

    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /condition/);
});

test('uses fallback workflow name when name is missing', () => {
    const yaml = `
jobs:
  build:
    runs-on: ubuntu-latest
`;

    const result = parseGitHubWorkflow(yaml);

    assert.equal(
        result.workflowName,
        'Imported GitHub Actions Workflow'
    );
});


test('rejects circular job dependencies', () => {
    const yaml = `
jobs:
  build:
    needs: test
  test:
    needs: build
`;

    assert.throws(
        () => parseGitHubWorkflow(yaml),
        /circular job dependency/
    );
});

test('supports YAML anchors and aliases', () => {
    const yaml = `
jobs:
  build:
    runs-on: &runner ubuntu-latest
  test:
    runs-on: *runner
    needs: build
`;

    const result = parseGitHubWorkflow(yaml);

    assert.equal(result.jobs[0].metadata.runsOn, 'ubuntu-latest');
    assert.equal(result.jobs[1].metadata.runsOn, 'ubuntu-latest');
});
