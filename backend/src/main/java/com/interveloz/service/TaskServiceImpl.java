package com.interveloz.service;

import com.interveloz.dto.HeatmapDayDto;
import com.interveloz.dto.TaskDto;
import com.interveloz.dto.TaskFilterRequest;
import com.interveloz.dto.TaskSummaryDto;
import com.interveloz.dto.CreateTaskRequest;
import com.interveloz.dto.UpdateTaskRequest;
import com.interveloz.dto.UpdateTaskStatusRequest;
import com.interveloz.entity.Task;
import com.interveloz.entity.User;
import com.interveloz.exception.NotFoundException;
import com.interveloz.repository.TaskRepository;
import com.interveloz.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class TaskServiceImpl implements TaskService {

    private static final List<String> OPEN_STATUSES = List.of("PENDING", "IN_PROGRESS");
    private static final List<String> ALL_STATUSES = List.of("PENDING", "IN_PROGRESS", "COMPLETED");
    private static final List<String> VALID_PRIORITIES = List.of("LOW", "MEDIUM", "HIGH", "URGENT");

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public TaskServiceImpl(TaskRepository taskRepository, UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
    }

    @Override
    public TaskDto create(CreateTaskRequest request, UUID creatorId) {
        validateRequest(request);

        // Si no se especifica responsable, asignar al creador por defecto
        // Regla de negocio: toda tarea debe tener un responsable
        UUID assigneeId = request.assigneeId() != null ? request.assigneeId() : creatorId;

        Task task = new Task(
                request.title(),
                request.description(),
                creatorId,
                assigneeId,
                request.areaId()
        );

        if (request.status() != null && ALL_STATUSES.contains(request.status().toUpperCase())) {
            task.setStatus(request.status().toUpperCase());
        }
        if (request.priority() != null && VALID_PRIORITIES.contains(request.priority().toUpperCase())) {
            task.setPriority(request.priority().toUpperCase());
        }
        if (request.dueDate() != null) {
            Instant dueInstant = request.dueDate().atStartOfDay(ZoneId.systemDefault()).toInstant();
            task.setDueDate(dueInstant);
            task.setHasTime(request.hasTime() != null && request.hasTime());
        }
        if (request.objectType() != null) task.setObjectType(request.objectType());
        if (request.objectId() != null) task.setObjectId(request.objectId());
        if (request.objectUrl() != null) task.setObjectUrl(request.objectUrl());

        Task saved = taskRepository.save(task);
        return toDto(saved);
    }

    @Override
    public TaskDto findById(UUID id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Task not found with id: " + id));
        return toDto(task);
    }

    @Override
    public List<TaskDto> findAll() {
        return taskRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public Page<TaskDto> findFiltered(TaskFilterRequest filter, int page, int size, String sortBy, String sortDir) {
        Sort sort = Sort.by(Sort.Direction.fromString(sortDir), sortBy);
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Task> taskPage = taskRepository.findAll((root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (filter.statuses() != null && !filter.statuses().isEmpty()) {
                predicates.add(root.get("status").in(filter.statuses()));
            }
            if (filter.areaId() != null) {
                predicates.add(cb.equal(root.get("areaId"), filter.areaId()));
            }
            if (filter.assigneeId() != null) {
                predicates.add(cb.equal(root.get("assigneeId"), filter.assigneeId()));
            }
            if (filter.creatorId() != null) {
                predicates.add(cb.equal(root.get("creatorId"), filter.creatorId()));
            }
            if (filter.dueDateFrom() != null) {
                Instant fromInstant = filter.dueDateFrom().atStartOfDay(ZoneId.systemDefault()).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("dueDate"), fromInstant));
            }
            if (filter.dueDateTo() != null) {
                Instant toInstant = filter.dueDateTo().atTime(23, 59, 59).atZone(ZoneId.systemDefault()).toInstant();
                predicates.add(cb.lessThanOrEqualTo(root.get("dueDate"), toInstant));
            }
            if (Boolean.TRUE.equals(filter.completedOnly())) {
                predicates.add(cb.equal(root.get("status"), "COMPLETED"));
            }
            if (Boolean.TRUE.equals(filter.overdueOnly())) {
                Instant now = Instant.now();
                predicates.add(cb.lessThan(root.get("dueDate"), now));
                predicates.add(root.get("status").in(OPEN_STATUSES));
            }
            if (filter.objectType() != null) {
                predicates.add(cb.equal(root.get("objectType"), filter.objectType()));
            }
            if (filter.objectId() != null) {
                predicates.add(cb.equal(root.get("objectId"), filter.objectId()));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        }, pageable);
        return taskPage.map(this::toDto);
    }

    @Override
    public TaskDto update(UUID id, UpdateTaskRequest request) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Task not found with id: " + id));

        validateRequest(request);

        task.setTitle(request.title());
        task.setDescription(request.description());
        if (request.status() != null && ALL_STATUSES.contains(request.status().toUpperCase())) {
            task.setStatus(request.status().toUpperCase());
        }
        if (request.priority() != null && VALID_PRIORITIES.contains(request.priority().toUpperCase())) {
            task.setPriority(request.priority().toUpperCase());
        }
        if (request.dueDate() != null) {
            Instant dueInstant = request.dueDate().atStartOfDay(ZoneId.systemDefault()).toInstant();
            task.setDueDate(dueInstant);
            task.setHasTime(request.hasTime() != null && request.hasTime());
        } else {
            task.setDueDate(null);
            task.setHasTime(false);
        }
        if (request.assigneeId() != null) task.setAssigneeId(request.assigneeId());
        if (request.areaId() != null) task.setAreaId(request.areaId());
        if (request.objectType() != null) task.setObjectType(request.objectType());
        if (request.objectId() != null) task.setObjectId(request.objectId());
        if (request.objectUrl() != null) task.setObjectUrl(request.objectUrl());

        Task saved = taskRepository.save(task);
        return toDto(saved);
    }

    @Override
    public TaskDto updateStatus(UUID id, UpdateTaskStatusRequest request) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Task not found with id: " + id));

        String newStatus = request.status().toUpperCase();
        if (!ALL_STATUSES.contains(newStatus)) {
            throw new IllegalArgumentException("Invalid status: " + request.status());
        }
        task.setStatus(newStatus);
        Task saved = taskRepository.save(task);
        return toDto(saved);
    }

    @Override
    public void delete(UUID id) {
        if (!taskRepository.existsById(id)) {
            throw new NotFoundException("Task not found with id: " + id);
        }
        taskRepository.deleteById(id);
    }

    @Override
    public List<TaskSummaryDto> findAssignedTasksForUser(UUID userId, boolean ascending) {
        List<Task> tasks = ascending
                ? taskRepository.findByAssigneeIdOrderByCreatedAtAsc(userId)
                : taskRepository.findByAssigneeIdOrderByCreatedAtDesc(userId);
        return tasks.stream().map(this::toSummaryDto).collect(Collectors.toList());
    }

    @Override
    public List<TaskSummaryDto> findAssignedOpenTasksForUser(UUID userId, boolean ascending) {
        List<Task> tasks = taskRepository.findByAssigneeIdAndStatusIn(userId, OPEN_STATUSES);
        if (!ascending) {
            tasks = tasks.stream().sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt())).collect(Collectors.toList());
        }
        return tasks.stream().map(this::toSummaryDto).collect(Collectors.toList());
    }

    @Override
    public long countAssignedOpenTasks(UUID userId) {
        return taskRepository.countByAssigneeIdAndStatusIn(userId, OPEN_STATUSES);
    }

    @Override
    public List<TaskDto> findTasksByUserAndArea(UUID userId, List<UUID> areaIds) {
        List<Task> tasks = taskRepository.findByAreaIdsAndStatusIn(areaIds, ALL_STATUSES);
        return tasks.stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<TaskDto> findTasksByObject(String objectType, String objectId) {
        return taskRepository.findByObjectTypeAndObjectId(objectType, objectId)
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public Optional<TaskDto> findByFlowableTaskId(String flowableTaskId) {
        return taskRepository.findByFlowableTaskId(flowableTaskId).map(this::toDto);
    }

    @Override
    public List<HeatmapDayDto> getHeatmapData(UUID userId, int year, int month) {
        LocalDate startOfMonth = LocalDate.of(year, month, 1);
        LocalDate endOfMonth = startOfMonth.withDayOfMonth(startOfMonth.lengthOfMonth());

        Instant start = startOfMonth.atStartOfDay(ZoneId.systemDefault()).toInstant();
        Instant end = endOfMonth.atTime(23, 59, 59).atZone(ZoneId.systemDefault()).toInstant();

        List<Task> tasks = taskRepository.findByAssigneeIdAndStatusIn(userId, ALL_STATUSES);
        tasks = tasks.stream()
                .filter(t -> t.getDueDate() != null)
                .filter(t -> !t.getDueDate().isBefore(start) && !t.getDueDate().isAfter(end))
                .collect(Collectors.toList());

        Map<LocalDate, Long> countByDay = tasks.stream()
                .collect(Collectors.groupingBy(
                        t -> t.getDueDate().atZone(ZoneId.systemDefault()).toLocalDate(),
                        Collectors.counting()
                ));

        long maxCount = countByDay.values().stream().max(Long::compare).orElse(0L);

        return countByDay.entrySet().stream()
                .map(e -> new HeatmapDayDto(
                        e.getKey(),
                        e.getValue().intValue(),
                        maxCount > 0 ? (double) e.getValue() / maxCount : 0.0
                ))
                .collect(Collectors.toList());
    }

    @Override
    public long countOverdueTasks(UUID userId) {
        return taskRepository.findByAssigneeIdAndStatusIn(userId, OPEN_STATUSES).stream()
                .filter(t -> t.getDueDate() != null && t.getDueDate().isBefore(Instant.now()))
                .count();
    }

    private void validateRequest(CreateTaskRequest request) {
        if (request.title() == null || request.title().trim().isEmpty()) {
            throw new IllegalArgumentException("Title is required");
        }
        if (request.title().length() > 200) {
            throw new IllegalArgumentException("Title must not exceed 200 characters");
        }
    }

    private void validateRequest(UpdateTaskRequest request) {
        if (request.title() == null || request.title().trim().isEmpty()) {
            throw new IllegalArgumentException("Title is required");
        }
        if (request.title().length() > 200) {
            throw new IllegalArgumentException("Title must not exceed 200 characters");
        }
    }

    private TaskDto toDto(Task task) {
        User creator = userRepository.findById(task.getCreatorId()).orElse(null);
        User assignee = task.getAssigneeId() != null ? userRepository.findById(task.getAssigneeId()).orElse(null) : null;

        // Convert Instant to LocalDate for dueDate
        LocalDate dueDate = task.getDueDate() != null
                ? task.getDueDate().atZone(ZoneId.systemDefault()).toLocalDate()
                : null;

        return new TaskDto(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                dueDate,
                task.isHasTime(),
                task.getCreatorId(),
                creator != null ? creator.getEmail() : null,
                creator != null ? creator.getFullName() : null,
                task.getAssigneeId(),
                assignee != null ? assignee.getEmail() : null,
                assignee != null ? assignee.getFullName() : null,
                task.getAreaId(),
                null, // areaName - would need AreaRepository
                task.getObjectType(),
                task.getObjectId(),
                task.getObjectUrl(),
                task.getFlowableTaskId(),
                task.getProcessInstanceId(),
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }

    private TaskSummaryDto toSummaryDto(Task task) {
        // Convert Instant to LocalDate for dueDate
        LocalDate dueDate = task.getDueDate() != null
                ? task.getDueDate().atZone(ZoneId.systemDefault()).toLocalDate()
                : null;

        return new TaskSummaryDto(
                task.getId(),
                task.getTitle(),
                task.getStatus(),
                task.getPriority(),
                dueDate,
                task.isHasTime(),
                task.getObjectType(),
                task.getObjectId(),
                task.getObjectUrl(),
                task.getCreatedAt()
        );
    }
}