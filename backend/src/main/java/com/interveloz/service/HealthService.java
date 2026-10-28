package com.interveloz.service;

import com.interveloz.dto.HealthResponse;

/**
 * Contract for the technical health check endpoint (S4).
 */
public interface HealthService {

    /**
     * Checks the database and the Flowable engine; the top-level status is
     * "UP" only when both components are "UP".
     */
    HealthResponse checkHealth();
}
