package com.interveloz.dto;

import java.time.Instant;

/**
 * One active user task as exposed by GET /api/tasks (S4).
 * created and dueDate are ISO-8601 timestamp strings (nullable).
 * priority is the Flowable task priority (higher = more urgent).
 */
public record TaskDto(String taskId, String name, String processInstanceId, String processKey, String created, Integer priority, String dueDate) {
}
