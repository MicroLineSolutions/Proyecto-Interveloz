package com.interveloz.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.interveloz.dto.ProcessDefinitionsResponse;
import com.interveloz.dto.StartProcessRequest;
import com.interveloz.dto.StartProcessResponse;
import com.interveloz.service.WorkflowService;

/**
 * REST boundary for deployed process definitions and process starts (S4).
 * Controllers never touch Flowable services directly (S8); everything goes
 * through the service interface.
 */
@RestController
public class WorkflowProcessController {

    private final WorkflowService workflowService;

    public WorkflowProcessController(WorkflowService workflowService) {
        this.workflowService = workflowService;
    }

    /** GET /api/workflows -> deployed process definitions. */
    @GetMapping("/api/workflows")
    public ProcessDefinitionsResponse listProcesses() {
        return new ProcessDefinitionsResponse(workflowService.listProcessDefinitions());
    }

    /**
     * POST /api/workflows/{processKey} -> 201 with the new instance data;
     * 404 for an unknown process key. The body with variables is optional.
     */
    @PostMapping("/api/workflows/{processKey}")
    public ResponseEntity<StartProcessResponse> startProcess(
        @PathVariable String processKey,
        @RequestBody(required = false) StartProcessRequest request
    ) {
        Map<String, Object> variables = request != null && request.variables() != null
            ? request.variables()
            : Map.of();
        StartProcessResponse response = workflowService.startProcess(processKey, variables);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
