package com.interveloz.dto;

import java.util.List;

/**
 * Root object of the GET /api/tasks response (S4):
 * {@code {"tasks":[...]}}.
 */
public record TasksResponse(List<TaskDto> tasks) {
}
