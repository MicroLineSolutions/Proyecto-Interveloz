package com.interveloz.controller;

import com.interveloz.dto.HeatmapDayDto;
import com.interveloz.dto.TaskDto;
import com.interveloz.dto.TaskFilterRequest;
import com.interveloz.dto.TaskSummaryDto;
import com.interveloz.dto.CreateTaskRequest;
import com.interveloz.dto.UpdateTaskRequest;
import com.interveloz.dto.UpdateTaskStatusRequest;
import com.interveloz.service.AuthService;
import com.interveloz.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;
    private final AuthService authService;

    public TaskController(TaskService taskService, AuthService authService) {
        this.taskService = taskService;
        this.authService = authService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('TAREAS_CREAR')")
    public ResponseEntity<TaskDto> create(
            @Valid @RequestBody CreateTaskRequest request,
            Authentication authentication) {
        var user = authService.findByEmail(authentication.getName());
        TaskDto created = taskService.create(request, user.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('TAREAS_VER_TODAS') or hasAuthority('TAREAS_VER_GRUPO') or hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<Page<TaskDto>> findFiltered(
            @RequestParam(required = false) List<String> statuses,
            @RequestParam(required = false) UUID areaId,
            @RequestParam(required = false) UUID assigneeId,
            @RequestParam(required = false) UUID creatorId,
            @RequestParam(required = false) java.time.LocalDate dueDateFrom,
            @RequestParam(required = false) java.time.LocalDate dueDateTo,
            @RequestParam(required = false) Boolean completedOnly,
            @RequestParam(required = false) Boolean overdueOnly,
            @RequestParam(required = false) String objectType,
            @RequestParam(required = false) String objectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir,
            Authentication authentication) {

        var user = authService.findByEmail(authentication.getName());
        UUID currentUserId = user.getId();

        TaskFilterRequest filter = new TaskFilterRequest(
                statuses, areaId, assigneeId, creatorId,
                dueDateFrom, dueDateTo, completedOnly, overdueOnly,
                objectType, objectId
        );
        return ResponseEntity.ok(taskService.findFiltered(filter, page, size, sortBy, sortDir));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('TAREAS_VER_TODAS') or hasAuthority('TAREAS_VER_GRUPO') or hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<TaskDto> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(taskService.findById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('TAREAS_EDITAR')")
    public ResponseEntity<TaskDto> update(@PathVariable UUID id, @Valid @RequestBody UpdateTaskRequest request) {
        return ResponseEntity.ok(taskService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('TAREAS_EDITAR')")
    public ResponseEntity<TaskDto> updateStatus(@PathVariable UUID id, @Valid @RequestBody UpdateTaskStatusRequest request) {
        return ResponseEntity.ok(taskService.updateStatus(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('TAREAS_ELIMINAR')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        taskService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/my-tasks")
    @PreAuthorize("hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<List<TaskSummaryDto>> findMyTasks(
            @RequestParam(defaultValue = "true") boolean ascending,
            Authentication authentication) {
        var user = authService.findByEmail(authentication.getName());
        return ResponseEntity.ok(taskService.findAssignedTasksForUser(user.getId(), ascending));
    }

    @GetMapping("/my-tasks/open")
    @PreAuthorize("hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<List<TaskSummaryDto>> findMyOpenTasks(
            @RequestParam(defaultValue = "true") boolean ascending,
            Authentication authentication) {
        var user = authService.findByEmail(authentication.getName());
        return ResponseEntity.ok(taskService.findAssignedOpenTasksForUser(user.getId(), ascending));
    }

    @GetMapping("/my-tasks/count-open")
    @PreAuthorize("hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<Long> countMyOpenTasks(Authentication authentication) {
        var user = authService.findByEmail(authentication.getName());
        return ResponseEntity.ok(taskService.countAssignedOpenTasks(user.getId()));
    }

    @GetMapping("/my-tasks/overdue-count")
    @PreAuthorize("hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<Long> countMyOverdueTasks(Authentication authentication) {
        var user = authService.findByEmail(authentication.getName());
        return ResponseEntity.ok(taskService.countOverdueTasks(user.getId()));
    }

    @GetMapping("/by-object")
    @PreAuthorize("hasAuthority('TAREAS_VER_TODAS') or hasAuthority('TAREAS_VER_GRUPO') or hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<List<TaskDto>> findByObject(
            @RequestParam String objectType,
            @RequestParam String objectId) {
        return ResponseEntity.ok(taskService.findTasksByObject(objectType, objectId));
    }

    @GetMapping("/heatmap")
    @PreAuthorize("hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<List<HeatmapDayDto>> getHeatmap(
            @RequestParam int year,
            @RequestParam int month,
            Authentication authentication) {
        var user = authService.findByEmail(authentication.getName());
        return ResponseEntity.ok(taskService.getHeatmapData(user.getId(), year, month));
    }

    @GetMapping("/flowable/{flowableTaskId}")
    @PreAuthorize("hasAuthority('TAREAS_VER_TODAS') or hasAuthority('TAREAS_VER_GRUPO') or hasAuthority('TAREAS_VER_PROPIAS')")
    public ResponseEntity<TaskDto> findByFlowableTaskId(@PathVariable String flowableTaskId) {
        return taskService.findByFlowableTaskId(flowableTaskId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}