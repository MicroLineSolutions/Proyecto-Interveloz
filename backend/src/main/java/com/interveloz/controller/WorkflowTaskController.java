package com.interveloz.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.interveloz.dto.CompleteTaskRequest;
import com.interveloz.dto.CompleteTaskResponse;
import com.interveloz.dto.FlowableTaskDto;
import com.interveloz.dto.TasksResponse;
import com.interveloz.service.WorkflowService;

/**
 * REST boundary for active user tasks and task completion (S4).
 */
@RestController
@RequestMapping("/api/workflow")
public class WorkflowTaskController {

    private final WorkflowService workflowService;

    public WorkflowTaskController(WorkflowService workflowService) {
        this.workflowService = workflowService;
    }

    /** GET /api/workflow/tasks -> active user tasks. */
    @GetMapping("/tasks")
    public TasksResponse listTasks() {
        return new TasksResponse(workflowService.listActiveTasks());
    }

    /**
     * POST /api/workflow/tasks/{taskId}/complete -> 200 with completion data;
     * 404 for an unknown task. The body with variables is optional
     * (defaults to an empty map).
     */
    @PostMapping("/tasks/{taskId}/complete")
    public ResponseEntity<CompleteTaskResponse> completeTask(
        @PathVariable String taskId,
        @RequestBody(required = false) CompleteTaskRequest request
    ) {
        Map<String, Object> variables = request != null && request.variables() != null
            ? request.variables()
            : Map.of();
        return ResponseEntity.ok(workflowService.completeTask(taskId, variables));
    }
}