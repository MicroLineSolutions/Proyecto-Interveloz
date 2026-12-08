package com.interveloz.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Map;

public record FlowableTaskDto(
    String id,
    String name,
    @JsonProperty("process_instance_id") String processInstanceId,
    @JsonProperty("process_key") String processKey,
    String created,
    Integer priority,
    @JsonProperty("due_date") String dueDate,
    Map<String, Object> variables
) {}