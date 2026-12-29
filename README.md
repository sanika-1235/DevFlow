
# DevFlow - CI Pipeline Scheduling Simulator

**Simulate, compare, and analyze CI pipeline execution using multiple scheduling strategies.**

DevFlow is a CI pipeline scheduling simulator that models how jobs in a Continuous Integration (CI) pipeline execute across multiple workers.

It validates job dependencies, detects circular dependencies, simulates job execution, analyzes critical paths, compares scheduling policies, and evaluates worker allocation to understand pipeline performance.

The platform also uses historical simulation data to estimate pipeline execution time.

## Key Features

- **Pipeline Validation:** Validates job configurations, execution durations, worker counts, and dependencies.
- **Dependency Graph Analysis:** Builds dependency graphs and detects circular dependencies.
- **Multi-Worker Simulation:** Simulates pipeline execution across configurable workers.
- **Scheduling Policies:** Supports FIFO, Shortest Job First (SJF), and Critical Path scheduling.
- **Critical Path Analysis:** Calculates earliest start times, latest start times, slack, and critical jobs.
- **Policy Comparison:** Compares scheduling strategies using execution and resource utilization metrics.
- **Policy Recommendation:** Recommends a scheduling policy based on simulation results.
- **Worker Count Analysis:** Evaluates pipeline performance across different worker counts.
- **Execution-Time Prediction:** Estimates makespan using historical simulation records and pipeline similarity.
- **Timeline Visualization:** Displays job execution across worker lanes using a Gantt-style timeline.
- **Execution History:** Stores and retrieves simulation results using MongoDB.

## Scheduling Strategies

| Strategy | Description |
|---|---|
| FIFO | Schedules ready jobs in the order they enter the ready queue. |
| SJF | Prioritizes available jobs with shorter execution durations. |
| Critical Path | Prioritizes jobs based on their importance to the pipeline's critical path. |

## Performance Metrics

| Metric | Description |
|---|---|
| Makespan | Total time required to complete the pipeline. |
| Worker Utilization | Percentage of available worker time spent executing jobs. |
| Total Queue Waiting Time | Combined waiting time of all jobs before execution. |
| Average Queue Waiting Time | Average waiting time across all jobs. |
| Critical Path Duration | Total duration of the pipeline's critical path. |
| Job Slack | Time a job can be delayed without affecting the overall project completion time. |

## Tech Stack

**Frontend**
- React
- Vite
- CSS

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB Atlas
- Mongoose

**Testing**
- Node.js Test Runner
- Supertest
- Playwright

**Development Tools**
- Git
- GitHub
- npm

## Architecture

DevFlow uses a React frontend and an Express backend.

1. Users define pipeline jobs, durations, dependencies, and worker counts.
2. The backend validates the pipeline configuration.
3. The dependency graph is constructed and checked for cycles.
4. The scheduler executes jobs using the selected scheduling policy.
5. Critical path analysis identifies important jobs and scheduling constraints.
6. Performance metrics are calculated and displayed in the frontend.
7. Comparison and worker analysis evaluate alternative scheduling configurations.
8. Simulation results are stored in MongoDB.
9. Historical records can be used for makespan prediction.

## Project Structure

```text
DevFlow/
|
|-- client/
|   |-- public/
|   |-- src/
|   |   |-- assets/
|   |   |-- App.jsx
|   |   |-- App.css
|   |   |-- index.css
|   |   |-- main.jsx
|   |-- index.html
|   |-- package.json
|   |-- vite.config.js
|
|-- src/
|   |-- models/
|   |   |-- Simulation.js
|   |-- criticalPath.js
|   |-- db-check.js
|   |-- db.js
|   |-- graph.js
|   |-- prediction.js
|   |-- scheduler.js
|   |-- server.js
|   |-- validator.js
|
|-- tests/
|   |-- api.test.js
|   |-- criticalPath.test.js
|   |-- prediction.test.js
|   |-- scheduler.test.js
|   |-- validator.test.js
|
|-- e2e/
|   |-- dashboard.spec.js
|
|-- .env
|-- .gitignore
|-- package.json
|-- package-lock.json
|-- playwright.config.js
|-- README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- npm
- A MongoDB Atlas account or a MongoDB connection string

### 1. Clone the Repository

```bash
git clone https://github.com/sanika-1235/DevFlow.git
cd DevFlow
```

### 2. Install Backend Dependencies

From the root project directory:

```bash
npm install
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
cd ..
```

### 4. Configure Environment Variables

Create a `.env` file in the root `DevFlow` directory.

Add your MongoDB connection string:

```env
MONGODB_URI=your_mongodb_connection_string
```

Replace the placeholder with your actual connection string.

**Important:** Never commit your `.env` file or expose database credentials publicly.

### 5. Start the Backend

From the root project directory:

```bash
node src/server.js
```

The backend connects to MongoDB before starting the Express server.

The API is available at:

```text
http://localhost:3000
```

### 6. Start the Frontend

Open a separate terminal:

```bash
cd client
npm run dev
```

Open the Vite development URL displayed in the terminal.

The frontend communicates with the backend through the configured Vite API proxy.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks backend health and status. |
| POST | `/api/simulate` | Executes a pipeline using a selected scheduling policy and saves the result. |
| POST | `/api/compare` | Compares the supported scheduling policies. |
| POST | `/api/recommend-policy` | Recommends a scheduling policy based on pipeline analysis. |
| POST | `/api/worker-analysis` | Compares pipeline performance across different worker counts. |
| POST | `/api/critical-path` | Calculates critical path information for a pipeline. |
| POST | `/api/predict-makespan` | Estimates pipeline makespan using historical simulation data. |
| GET | `/api/history` | Retrieves recent saved simulation records. |

## Testing

DevFlow includes unit tests, API integration tests, and browser-based end-to-end tests.

### 1. Unit and API Integration Tests

From the root project directory:

```bash
npm test
```

This runs the Node.js test suite, including:

- Pipeline validation tests
- Dependency graph tests
- Scheduling algorithm tests
- Critical path tests
- Prediction tests
- API integration tests using Supertest

MongoDB must be accessible for the database-dependent API integration tests.

### 2. Playwright End-to-End Tests

Install the Playwright Chromium browser once:

```bash
npx playwright install chromium
```

Run the browser tests:

```bash
npx playwright test
```

The Playwright configuration starts the backend and frontend automatically.

MongoDB must be accessible because the backend connects to the database during startup.

The end-to-end tests cover dashboard workflows, simulations, policy comparisons, worker analysis, prediction, history, and input validation.

### 3. Production Build

Build the frontend:

```bash
npm --prefix client run build
```

The production build is generated in `client/dist`.

The Express backend serves the production frontend when the build is available.

Start the backend:

```bash
node src/server.js
```

Open:

```text
http://localhost:3000
```

## Future Enhancements

- Interactive visual DAG editor.
- GitHub Actions workflow integration.
- Intelligent pipeline caching.
- Resource-aware scheduling.
- Large-scale scheduling benchmarks.
- Dynamic worker allocation.
- Enhanced execution-time prediction.

## Project Status

**Core scheduling simulator implemented.**

The project includes pipeline validation, dependency analysis, multi-worker scheduling, critical path analysis, policy comparison, worker count analysis, historical prediction, execution history, and automated testing.

## Author

**Sanika K. S.**

- GitHub: [sanika-1235](https://github.com/sanika-1235)
- Repository: [DevFlow](https://github.com/sanika-1235/DevFlow)

---

DevFlow explores how scheduling decisions, dependency management, and worker allocation influence the performance of CI pipelines.
