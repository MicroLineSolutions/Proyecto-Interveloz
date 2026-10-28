package com.interveloz.dto;

import java.util.Map;

/**
 * API response of GET /api/health (S4):
 * {@code {"status":"UP","components":{"database":"UP","flowable":"UP"}}}.
 */
public record HealthResponse(String status, Map<String, String> components) {
}
