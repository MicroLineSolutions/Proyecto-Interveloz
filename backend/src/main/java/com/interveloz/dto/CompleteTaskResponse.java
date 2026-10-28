package com.interveloz.dto;

/**
 * POST /api/tasks/{taskId}/complete response (S4).
 */
public record CompleteTaskResponse(String taskId, boolean completed, boolean processEnded) {
}
