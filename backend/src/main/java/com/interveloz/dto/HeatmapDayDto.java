package com.interveloz.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDate;

public record HeatmapDayDto(
    @JsonProperty("date") LocalDate date,
    @JsonProperty("task_count") int taskCount,
    @JsonProperty("intensity") double intensity
) {}