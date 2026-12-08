package com.interveloz.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TaskDto(
    UUID id,
    String title,
    String description,
    String status,
    String priority,
    @JsonProperty("due_date") LocalDate dueDate,
    @JsonProperty("has_time") boolean hasTime,
    @JsonProperty("creator_id") UUID creatorId,
    @JsonProperty("creator_email") String creatorEmail,
    @JsonProperty("creator_name") String creatorName,
    @JsonProperty("assignee_id") UUID assigneeId,
    @JsonProperty("assignee_email") String assigneeEmail,
    @JsonProperty("assignee_name") String assigneeName,
    @JsonProperty("area_id") UUID areaId,
    @JsonProperty("area_name") String areaName,
    @JsonProperty("object_type") String objectType,
    @JsonProperty("object_id") String objectId,
    @JsonProperty("object_url") String objectUrl,
    @JsonProperty("flowable_task_id") String flowableTaskId,
    @JsonProperty("process_instance_id") String processInstanceId,
    @JsonProperty("created_at") Instant createdAt,
    @JsonProperty("updated_at") Instant updatedAt
) {}