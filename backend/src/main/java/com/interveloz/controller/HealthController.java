package com.interveloz.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.interveloz.dto.HealthResponse;
import com.interveloz.service.HealthService;

/**
 * Technical health endpoint of the stage 1 base (S4).
 */
@RestController
public class HealthController {

    private final HealthService healthService;

    public HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    /**
     * GET /api/health -> 200 while every component is UP, 503 as soon as any
     * component reports DOWN (S4).
     */
    @GetMapping("/api/health")
    public ResponseEntity<HealthResponse> health() {
        HealthResponse health = healthService.checkHealth();
        HttpStatus httpStatus = "UP".equals(health.status())
            ? HttpStatus.OK
            : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(httpStatus).body(health);
    }
}
