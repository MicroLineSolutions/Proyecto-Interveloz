package com.interveloz.dto;

/**
 * One active user task as exposed by GET /api/tasks (S4).
 * created is an ISO-8601 timestamp string.
 */
public record TaskDto(String taskId, String name, String processInstanceId, String processKey, String created) {
}
