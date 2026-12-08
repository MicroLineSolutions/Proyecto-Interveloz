import { useState } from 'react';
import { DataCard } from '../components/DataCard';
import { StatusBadge } from '../components/StatusBadge';
import { useAsync } from '../hooks/useAsync';
import {
  completeWorkflowTask,
  DEMO_PROCESS_KEY,
  getHealth,
  getProcesses,
  getWorkflowTasks,
  startProcess,
} from '../services/api';
import type { CompleteTaskResponse, StartProcessResponse, WorkflowTaskDto } from '../types/api';

interface ActionState {
  running: boolean;
  error: string | null;
  summary: string | null;
}

const idleActionState: ActionState = { running: false, error: null, summary: null };

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Technical validation page (stage 1): proves the React → REST → Spring →
 * Flowable → PostgreSQL chain. It only orchestrates services and hooks; no
 * business logic lives in this component.
 */
export function IntegrationPage() {
  const health = useAsync(getHealth, true);
  const processes = useAsync(getProcesses, true);
  const tasks = useAsync(getWorkflowTasks, true);

  const [startAction, setStartAction] = useState<ActionState>(idleActionState);
  const [completeAction, setCompleteAction] = useState<ActionState>(idleActionState);

  const firstTask: WorkflowTaskDto | undefined = tasks.data?.[0];
  const healthComponents = health.data ? Object.entries(health.data.components) : [];

  async function handleStartProcess(): Promise<void> {
    setStartAction({ running: true, error: null, summary: null });
    try {
      const started: StartProcessResponse = await startProcess(DEMO_PROCESS_KEY);
      setStartAction({
        running: false,
        error: null,
        summary: JSON.stringify(started, null, 2),
      });
      void tasks.run();
    } catch (error) {
      setStartAction({ running: false, error: toErrorMessage(error), summary: null });
    }
  }

  async function handleRefreshTasks(): Promise<void> {
    await tasks.run();
  }

  async function handleCompleteFirstTask(): Promise<void> {
    if (!firstTask) {
      setCompleteAction({ running: false, error: 'No active task to complete.', summary: null });
      return;
    }
    setCompleteAction({ running: true, error: null, summary: null });
    try {
      const result: CompleteTaskResponse = await completeWorkflowTask(firstTask.taskId);
      setCompleteAction({
        running: false,
        error: null,
        summary: JSON.stringify(result, null, 2),
      });
      void tasks.run();
    } catch (error) {
      setCompleteAction({ running: false, error: toErrorMessage(error), summary: null });
    }
  }

  return (
    <>
      <DataCard title="Health" loading={health.loading} error={health.error?.message ?? null}>
        {healthComponents.length > 0 ? (
          <div className="badge-row">
            {healthComponents.map(([component, value]) => (
              <StatusBadge key={component} label={component} value={value} />
            ))}
          </div>
        ) : (
          !health.loading && <p className="card-hint">No health data yet.</p>
        )}
      </DataCard>

      <DataCard
        title="Process definitions"
        loading={processes.loading}
        error={processes.error?.message ?? null}
      >
        <div className="card-actions">
          <button
            type="button"
            className="button"
            onClick={handleStartProcess}
            disabled={startAction.running}
          >
            {startAction.running ? 'Starting…' : 'Start demo process'}
          </button>
        </div>
        {startAction.error ? <p className="card-error">{startAction.error}</p> : null}
        {startAction.summary ? <pre className="code-block">{startAction.summary}</pre> : null}
        {processes.data && processes.data.length > 0 ? (
          <pre className="code-block">{JSON.stringify(processes.data, null, 2)}</pre>
        ) : (
          !processes.loading && (
            <p className="card-hint">No deployed process definitions returned.</p>
          )
        )}
      </DataCard>

      <DataCard title="Tasks" loading={tasks.loading} error={tasks.error?.message ?? null}>
        <div className="card-actions">
          <button
            type="button"
            className="button"
            onClick={handleRefreshTasks}
            disabled={tasks.loading}
          >
            Refresh tasks
          </button>
          <button
            type="button"
            className="button"
            onClick={handleCompleteFirstTask}
            disabled={completeAction.running || !firstTask}
          >
            {completeAction.running ? 'Completing…' : 'Complete first task'}
          </button>
        </div>
        {completeAction.error ? <p className="card-error">{completeAction.error}</p> : null}
        {completeAction.summary ? <pre className="code-block">{completeAction.summary}</pre> : null}
        {tasks.data && tasks.data.length > 0 ? (
          <pre className="code-block">{JSON.stringify(tasks.data, null, 2)}</pre>
        ) : (
          !tasks.loading && (
            <p className="card-hint">
              {tasks.data ? 'No active tasks for the demo process.' : 'No tasks fetched yet.'}
            </p>
          )
        )}
      </DataCard>
    </>
  );
}