package com.interveloz.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.UUID;

public record AreaDto(
    UUID id,
    String name,
    String description,
    boolean enabled,
    @JsonProperty("created_at") java.time.Instant createdAt,
    @JsonProperty("updated_at") java.time.Instant updatedAt
) {}