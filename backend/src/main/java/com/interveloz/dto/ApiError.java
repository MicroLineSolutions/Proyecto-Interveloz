package com.interveloz.dto;

/**
 * Error shape for 4xx/5xx responses (S4):
 * {@code {"timestamp","status","error","message","path"}}.
 * timestamp is an ISO-8601 instant string, error is the HTTP reason phrase.
 */
public record ApiError(String timestamp, int status, String error, String message, String path) {
}
