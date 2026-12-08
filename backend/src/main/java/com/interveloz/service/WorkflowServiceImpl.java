package com.interveloz.service;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.flowable.engine.RepositoryService;
import org.flowable.engine.RuntimeService;
import org.flowable.engine.TaskService;
import org.flowable.engine.runtime.ProcessInstance;
import org.flowable.task.api.Task;
import org.springframework.stereotype.Service;

import com.interveloz.dto.CompleteTaskResponse;
import com.interveloz.dto.FlowableTaskDto;
import com.interveloz.dto.ProcessDefinitionDto;
import com.interveloz.dto.StartProcessResponse;
import com.interveloz.exception.NotFoundException;

/**
 * Flowable-backed implementation of the workflow operations. Only this service
 * layer touches the Flowable engine beans; controllers and business code stay
 * decoupled from Flowable classes (S6, S8).
 */
@Service
public class WorkflowServiceImpl implements WorkflowService {

    private final RepositoryService repositoryService;
    private final RuntimeService runtimeService;
    private final TaskService taskService;

    public WorkflowServiceImpl(
        RepositoryService repositoryService,
        RuntimeService runtimeService,
        TaskService taskService
    ) {
        this.repositoryService = repositoryService;
        this.runtimeService = runtimeService;
        this.taskService = taskService;
    }

    @Override
    public List<ProcessDefinitionDto> listProcessDefinitions() {
        return repositoryService.createProcessDefinitionQuery()
            .latestVersion()
            .orderByProcessDefinitionKey()
            .asc()
            .list()
            .stream()
            .map(definition -> new ProcessDefinitionDto(
                definition.getKey(),
                definition.getName(),
                definition.getVersion(),
                definition.getDeploymentId() != null
            ))
            .toList();
    }

    @Override
    public StartProcessResponse startProcess(String processKey, Map<String, Object> variables) {
        long existing = repositoryService.createProcessDefinitionQuery()
            .processDefinitionKey(processKey)
            .latestVersion()
            .count();
        if (existing == 0) {
            throw new NotFoundException("Process definition not found: " + processKey);
        }
        Instant startedAt = Instant.now();
        ProcessInstance instance = runtimeService.startProcessInstanceByKey(processKey, toMutable(variables));
        return new StartProcessResponse(instance.getId(), processKey, startedAt.toString());
    }

    @Override
    public List<FlowableTaskDto> listActiveTasks() {
        return taskService.createTaskQuery()
            .active()
            .orderByTaskCreateTime()
            .asc()
            .list()
            .stream()
            .map(this::toFlowableTaskDto)
            .toList();
    }

    @Override
    public CompleteTaskResponse completeTask(String taskId, Map<String, Object> variables) {
        Task task = taskService.createTaskQuery().taskId(taskId).singleResult();
        if (task == null) {
            throw new NotFoundException("Task not found: " + taskId);
        }
        String processInstanceId = task.getProcessInstanceId();
        taskService.complete(taskId, toMutable(variables));
        boolean processEnded = runtimeService.createProcessInstanceQuery()
            .processInstanceId(processInstanceId)
            .count() == 0;
        return new CompleteTaskResponse(taskId, true, processEnded);
    }

    private FlowableTaskDto toFlowableTaskDto(Task task) {
        String processKey = null;
        if (task.getProcessDefinitionId() != null) {
            var definition = repositoryService.createProcessDefinitionQuery()
                .processDefinitionId(task.getProcessDefinitionId())
                .singleResult();
            processKey = definition != null ? definition.getKey() : null;
        }
        String created = task.getCreateTime() != null ? task.getCreateTime().toInstant().toString() : null;
        Integer priority = task.getPriority();
        String dueDate = task.getDueDate() != null ? task.getDueDate().toInstant().toString() : null;
        Map<String, Object> variables = taskService.getVariables(task.getId());
        return new FlowableTaskDto(task.getId(), task.getName(), task.getProcessInstanceId(), processKey, created, priority, dueDate, variables);
    }

    private static Map<String, Object> toMutable(Map<String, Object> variables) {
        return variables == null ? new HashMap<>() : new HashMap<>(variables);
    }
}
