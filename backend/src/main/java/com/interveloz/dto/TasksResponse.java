package com.interveloz.dto;

import java.util.List;

/**
 * Root object of the GET /api/workflow/tasks response (S4):
 * {@code {"tasks":[...]}}.
 */
public record TasksResponse(List<FlowableTaskDto> tasks) {
}