package com.interveloz.dto;

import java.util.Map;

/**
 * Optional POST /api/workflows/{processKey} request body (S4).
 */
public record StartProcessRequest(Map<String, Object> variables) {
}
