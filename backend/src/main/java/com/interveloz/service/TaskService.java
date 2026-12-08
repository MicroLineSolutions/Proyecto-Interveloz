package com.interveloz.service;

import com.interveloz.dto.HeatmapDayDto;
import com.interveloz.dto.TaskDto;
import com.interveloz.dto.TaskFilterRequest;
import com.interveloz.dto.TaskSummaryDto;
import com.interveloz.dto.CreateTaskRequest;
import com.interveloz.dto.UpdateTaskRequest;
import com.interveloz.dto.UpdateTaskStatusRequest;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;

public interface TaskService {

    TaskDto create(CreateTaskRequest request, UUID creatorId);

    TaskDto findById(UUID id);

    List<TaskDto> findAll();

    Page<TaskDto> findFiltered(TaskFilterRequest filter, int page, int size, String sortBy, String sortDir);

    TaskDto update(UUID id, UpdateTaskRequest request);

    TaskDto updateStatus(UUID id, UpdateTaskStatusRequest request);

    void delete(UUID id);

    List<TaskSummaryDto> findAssignedTasksForUser(UUID userId, boolean ascending);

    List<TaskSummaryDto> findAssignedOpenTasksForUser(UUID userId, boolean ascending);

    long countAssignedOpenTasks(UUID userId);

    List<TaskDto> findTasksByUserAndArea(UUID userId, List<UUID> areaIds);

    List<TaskDto> findTasksByObject(String objectType, String objectId);

    Optional<TaskDto> findByFlowableTaskId(String flowableTaskId);

    List<HeatmapDayDto> getHeatmapData(UUID userId, int year, int month);

    long countOverdueTasks(UUID userId);
}