package com.interveloz.dto;

import java.util.Map;

/**
 * Optional POST /api/tasks/{taskId}/complete request body (S4).
 */
public record CompleteTaskRequest(Map<String, Object> variables) {
}
