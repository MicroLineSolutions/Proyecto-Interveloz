package com.interveloz.dto;

/**
 * POST /api/workflows/{processKey} response (S4).
 * startedAt is an ISO-8601 instant string.
 */
public record StartProcessResponse(String instanceId, String processKey, String startedAt) {
}
