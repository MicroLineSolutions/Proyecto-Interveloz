package com.interveloz.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TaskSummaryDto(
    UUID id,
    String title,
    String status,
    String priority,
    @JsonProperty("due_date") LocalDate dueDate,
    @JsonProperty("has_time") boolean hasTime,
    @JsonProperty("object_type") String objectType,
    @JsonProperty("object_id") String objectId,
    @JsonProperty("object_url") String objectUrl,
    @JsonProperty("created_at") Instant createdAt
) {}