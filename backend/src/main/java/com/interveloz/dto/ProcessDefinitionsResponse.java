package com.interveloz.dto;

import java.util.List;

/**
 * Root object of the GET /api/workflows response (S4):
 * {@code {"processes":[...]}}.
 */
public record ProcessDefinitionsResponse(List<ProcessDefinitionDto> processes) {
}
