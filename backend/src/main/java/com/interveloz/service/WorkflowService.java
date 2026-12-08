package com.interveloz.service;

import java.util.List;
import java.util.Map;

import com.interveloz.dto.CompleteTaskResponse;
import com.interveloz.dto.FlowableTaskDto;
import com.interveloz.dto.ProcessDefinitionDto;
import com.interveloz.dto.StartProcessResponse;

/**
 * Contract for the workflow-facing operations validated by the stage 1 demo
 * (S10): list deployed definitions, start an instance, list active tasks,
 * complete a task.
 */
public interface WorkflowService {

    List<ProcessDefinitionDto> listProcessDefinitions();

    /**
     * Starts an instance of the given process key; {@link NotFoundException}
     * for an unknown key.
     */
    StartProcessResponse startProcess(String processKey, Map<String, Object> variables);

    List<FlowableTaskDto> listActiveTasks();

    /**
     * Completes the given task with the provided variables;
     * {@link NotFoundException} for an unknown task.
     */
    CompleteTaskResponse completeTask(String taskId, Map<String, Object> variables);
}
