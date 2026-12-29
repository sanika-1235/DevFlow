
# DevFlow Frontend

The frontend for **DevFlow – CI Pipeline Scheduling Simulator**, a web application for simulating, comparing, and analyzing CI pipeline scheduling strategies.

## Tech Stack

- React
- Vite
- JavaScript
- CSS

## Features

- Create and configure CI pipeline jobs.
- Define job dependencies.
- Validate pipeline configurations.
- Visualize pipeline execution through Gantt timelines.
- Compare FIFO, SJF, and Critical Path scheduling policies.
- Analyze worker utilization and execution metrics.
- View critical path analysis and bottleneck information.
- Explore simulation history and scheduling recommendations.

## Getting Started

### Prerequisites

- Node.js
- npm
- DevFlow backend running locally

### Install Dependencies

From the frontend directory:

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

### Production Build

```bash
npm run build
```

The production files are generated in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Backend Integration

The frontend communicates with the DevFlow Express backend for pipeline simulation, scheduling analysis, policy comparison, and execution history.

During local development, ensure the backend is running at:

```text
http://localhost:3000
```

## Related Documentation

See the [root README](../README.md) for complete project documentation, backend setup, API endpoints, architecture, and testing instructions.
