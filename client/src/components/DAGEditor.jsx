
import {
  useCallback,
  useEffect,
  useState
} from 'react';

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  MarkerType,
  useReactFlow,
  useNodesState,
  useEdgesState
} from '@xyflow/react';

import '@xyflow/react/dist/style.css';
import './DAGEditor.css';

function JobNode({ id, data, selected }) {
  const { updateNodeData } = useReactFlow();

  return (
    <div className={`dag-job-node ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Left} />

      <div className="dag-node-header">
        <span>PIPELINE JOB</span>
        <strong>{data.jobId || 'Untitled'}</strong>
      </div>

      <div className="dag-node-fields">
        <label>
          Job ID
          <input
            value={data.jobId ?? ''}
            onChange={(event) =>
              updateNodeData(id, {
                jobId: event.target.value
              })
            }
            onClick={(event) => event.stopPropagation()}
          />
        </label>

        <label>
          Duration
          <input
            type="number"
            min="1"
            value={data.duration ?? 1}
            onChange={(event) =>
              updateNodeData(id, {
                duration: event.target.value
              })
            }
            onClick={(event) => event.stopPropagation()}
          />
        </label>
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = {
  job: JobNode
};

function createGraph(jobs) {
  const nodes = jobs.map((job, index) => ({
    id: `node-${index + 1}`,
    type: 'job',
    position: {
      x: 80 + (index % 3) * 270,
      y: 70 + Math.floor(index / 3) * 190
    },
    data: {
      jobId: String(job.id ?? ''),
      duration: job.duration ?? 1
    }
  }));

  const nodeIds = new Map(
    nodes.map((node) => [
      node.data.jobId,
      node.id
    ])
  );

  const edges = [];

  jobs.forEach((job) => {
    (job.dependencies || []).forEach((dependency) => {
      const source = nodeIds.get(String(dependency));
      const target = nodeIds.get(String(job.id));

      if (source && target) {
        edges.push({
          id: `${source}-${target}`,
          source,
          target,
          type: 'smoothstep',
          animated: true,
          selectable: true,
          interactionWidth: 20,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#818cf8'
          },
          style: {
            stroke: '#818cf8',
            strokeWidth: 2
          }
        });
      }
    });
  });

  return { nodes, edges };
}

export default function DAGEditor({
  initialJobs,
  onJobsChange
}) {
  const [initialGraph] = useState(() =>
    createGraph(initialJobs || [])
  );

  const [nodes, setNodes, onNodesChange] =
    useNodesState(initialGraph.nodes);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialGraph.edges);

  const handleConnect = useCallback((connection) => {
    setEdges((currentEdges) =>
      addEdge(
        {
          ...connection,
          type: 'smoothstep',
          animated: true,
          selectable: true,
          interactionWidth: 20,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#818cf8'
          },
          style: {
            stroke: '#818cf8',
            strokeWidth: 2
          }
        },
        currentEdges
      )
    );
  }, [setEdges]);

  const handleEdgeClick = useCallback((event, clickedEdge) => {
    event.stopPropagation();

    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        selected: edge.id === clickedEdge.id
      }))
    );
  }, [setEdges]);

  const deleteSelectedEdge = () => {
    setEdges((currentEdges) =>
      currentEdges.filter((edge) => !edge.selected)
    );
  };

  useEffect(() => {
    const jobs = nodes.map((node) => ({
      id: String(node.data.jobId ?? '').trim(),
      duration: Number(node.data.duration),
      dependencies: edges
        .filter((edge) => edge.target === node.id)
        .map((edge) =>
          String(
            nodes.find(
              (sourceNode) => sourceNode.id === edge.source
            )?.data.jobId ?? ''
          ).trim()
        )
        .filter(Boolean)
    }));

    onJobsChange(jobs);
  }, [nodes, edges, onJobsChange]);

  const addNewJob = () => {
    const existingIds = new Set(
      nodes.map((node) =>
        String(node.data.jobId).trim().toUpperCase()
      )
    );

    let jobId = '';

    for (let index = 0; index < 26; index += 1) {
      const candidate = String.fromCharCode(65 + index);

      if (!existingIds.has(candidate)) {
        jobId = candidate;
        break;
      }
    }

    if (!jobId) {
      let number = 1;

      while (existingIds.has(`JOB${number}`)) {
        number += 1;
      }

      jobId = `JOB${number}`;
    }

    const newNode = {
      id: `node-${Date.now()}`,
      type: 'job',
      position: {
        x: 100 + (nodes.length % 3) * 270,
        y: 100 + Math.floor(nodes.length / 3) * 190
      },
      data: {
        jobId,
        duration: 2
      }
    };

    setNodes((currentNodes) => [
      ...currentNodes,
      newNode
    ]);
  };

  const deleteSelected = () => {
    const selectedIds = nodes
      .filter((node) => node.selected)
      .map((node) => node.id);

    if (selectedIds.length === 0) return;

    setNodes((currentNodes) =>
      currentNodes.filter(
        (node) => !selectedIds.includes(node.id)
      )
    );

    setEdges((currentEdges) =>
      currentEdges.filter(
        (edge) =>
          !selectedIds.includes(edge.source) &&
          !selectedIds.includes(edge.target)
      )
    );
  };

  return (
    <div className="dag-editor">
      <div className="dag-toolbar">
        <div>
          <h4>Pipeline DAG Editor</h4>
          <p>
            Connect job nodes to define execution dependencies.
          </p>
        </div>

        <div className="dag-toolbar-actions">
          <button
            type="button"
            className="dag-add-button"
            onClick={addNewJob}
          >
            + Add Job
          </button>

          <button
            type="button"
            className="dag-delete-button"
            onClick={deleteSelected}
          >
            Delete Selected
          </button>

          <button
            type="button"
            className="dag-delete-button"
            onClick={deleteSelectedEdge}
          >
            Delete Selected Connection
          </button>
        </div>
      </div>

      <div className="dag-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={handleConnect}
          onEdgeClick={handleEdgeClick}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          deleteKeyCode={['Backspace', 'Delete']}
          minZoom={0.25}
          maxZoom={1.8}
        >
          <Background color="#334155" gap={22} />
          <Controls />

          <MiniMap
            nodeColor="#6366f1"
            maskColor="rgba(11, 17, 32, 0.75)"
          />
        </ReactFlow>
      </div>

      <p className="dag-hint">
        Drag nodes to arrange your pipeline. Connect the right
        handle of a job to the left handle of another job to
        create a dependency. Select a node and use Delete
        Selected to remove it. Select a connection and use
        Delete Selected Connection to remove only that dependency.
      </p>
    </div>
  );
}
