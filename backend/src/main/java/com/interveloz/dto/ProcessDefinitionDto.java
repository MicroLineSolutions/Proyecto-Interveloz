package com.interveloz.dto;

/**
 * One deployed process definition as exposed by GET /api/workflows (S4).
 */
public record ProcessDefinitionDto(String key, String name, int version, boolean deployed) {
}
