
import { useState } from 'react';
import './GitHubActionsImporter.css';

function GitHubActionsImporter({ onImport }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [defaultDuration, setDefaultDuration] = useState('1');
  const [parsedWorkflow, setParsedWorkflow] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    setSelectedFile(file ?? null);
    setParsedWorkflow(null);
    setError('');

    if (!file) return;

    if (!/\.(yml|yaml)$/i.test(file.name)) {
      setError('Please select a .yml or .yaml workflow file.');
      setSelectedFile(null);
      event.target.value = '';
    }
  }

  async function parseWorkflow() {
    if (!selectedFile) {
      setError('Select a GitHub Actions workflow file first.');
      return;
    }

    const duration = Number(defaultDuration);

    if (!Number.isFinite(duration) || duration <= 0) {
      setError('Default duration must be a positive number.');
      return;
    }

    setLoading(true);
    setError('');
    setParsedWorkflow(null);

    try {
      const workflowText = await selectedFile.text();

      const response = await fetch('/api/github-actions/parse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          workflowText,
          defaultDuration: duration
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || 'Unable to parse the workflow.'
        );
      }

      setParsedWorkflow(result);
    } catch (err) {
      setError(
        err.message || 'Something went wrong while parsing the workflow.'
      );
    } finally {
      setLoading(false);
    }
  }

  function importWorkflow() {
    if (!parsedWorkflow?.jobs?.length) {
      setError('Parse a valid workflow before importing.');
      return;
    }

    const jobs = parsedWorkflow.jobs.map((job) => ({
      id: job.id,
      duration: job.duration,
      dependencies: [...job.dependencies]
    }));

    onImport(jobs);
  }

  return (
    <section className="github-importer">
      <div className="github-importer-heading">
        <div>
          <h3>GitHub Actions Workflow Import</h3>
          <p>
            Import a GitHub Actions YAML workflow and convert its
            job dependencies into a DevFlow pipeline.
          </p>
        </div>

        <span className="github-importer-tag">YAML</span>
      </div>

      <div className="github-importer-controls">
        <div className="github-importer-file">
          <label htmlFor="github-workflow-file">
            Workflow file
          </label>

          <input
            id="github-workflow-file"
            type="file"
            accept=".yml,.yaml"
            onChange={handleFileChange}
          />

          {selectedFile && (
            <small>
              Selected: {selectedFile.name}
            </small>
          )}
        </div>

        <div className="github-importer-duration">
          <label htmlFor="github-default-duration">
            Estimated job duration
          </label>

          <input
            id="github-default-duration"
            type="number"
            min="0.01"
            step="any"
            value={defaultDuration}
            onChange={(event) => {
              setDefaultDuration(event.target.value);
              setParsedWorkflow(null);
              setError('');
            }}
          />
        </div>

        <button
          type="button"
          className="github-parse-button"
          onClick={parseWorkflow}
          disabled={!selectedFile || loading}
        >
          {loading ? 'Parsing Workflow...' : 'Parse Workflow'}
        </button>
      </div>

      {error && (
        <div className="github-importer-error" role="alert">
          {error}
        </div>
      )}

      {parsedWorkflow && (
        <div className="github-workflow-preview">
          <div className="github-preview-heading">
            <div>
              <h4>{parsedWorkflow.workflowName}</h4>
              <p>
                {parsedWorkflow.jobs.length} jobs detected
              </p>
            </div>

            <span className="github-preview-status">
              Parsed successfully
            </span>
          </div>

          <div className="github-workflow-jobs">
            {parsedWorkflow.jobs.map((job) => (
              <div className="github-workflow-job" key={job.id}>
                <div className="github-workflow-job-main">
                  <strong>{job.id}</strong>
                  <span>
                    Duration: {job.duration}
                  </span>
                </div>

                <div className="github-workflow-job-details">
                  <span>
                    Dependencies:{' '}
                    {job.dependencies.length
                      ? job.dependencies.join(', ')
                      : 'None'}
                  </span>

                  <span>
                    Runner: {job.metadata?.runsOn
                      ? Array.isArray(job.metadata.runsOn)
                        ? job.metadata.runsOn.join(', ')
                        : job.metadata.runsOn
                      : 'Not specified'}
                  </span>

                  <span>
                    Steps: {job.metadata?.stepCount ?? 0}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {parsedWorkflow.warnings?.length > 0 && (
            <div className="github-workflow-warnings">
              <strong>Workflow limitations</strong>

              <ul>
                {parsedWorkflow.warnings.map((warning, index) => (
                  <li key={`${index}-${warning}`}>
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="github-importer-note">
            Durations are estimates, not actual GitHub Actions
            execution times. Conditional jobs and matrix expansion
            are not simulated.
          </p>

          <button
            type="button"
            className="github-import-button"
            onClick={importWorkflow}
          >
            Import into DAG Editor
          </button>
        </div>
      )}
    </section>
  );
}

export default GitHubActionsImporter;
