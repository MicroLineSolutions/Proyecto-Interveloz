package com.interveloz.service;

import java.util.LinkedHashMap;
import java.util.Map;

import org.flowable.engine.TaskService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.interveloz.dto.HealthResponse;

/**
 * Aggregates the health of the technical base: database connectivity and
 * Flowable engine liveliness (S4, S14). Uses a plain JdbcTemplate and a cheap
 * Flowable query; no repositories and no business logic here.
 */
@Service
public class HealthServiceImpl implements HealthService {

    private static final String UP = "UP";
    private static final String DOWN = "DOWN";

    private final JdbcTemplate jdbcTemplate;
    private final TaskService taskService;

    public HealthServiceImpl(JdbcTemplate jdbcTemplate, TaskService taskService) {
        this.jdbcTemplate = jdbcTemplate;
        this.taskService = taskService;
    }

    @Override
    public HealthResponse checkHealth() {
        Map<String, String> components = new LinkedHashMap<>();
        components.put("database", checkDatabase());
        components.put("flowable", checkFlowable());
        boolean allUp = components.values().stream().allMatch(UP::equals);
        return new HealthResponse(allUp ? UP : DOWN, components);
    }

    /** Single-round-trip database connectivity check (S4). */
    private String checkDatabase() {
        try {
            Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            return result != null ? UP : DOWN;
        } catch (RuntimeException ex) {
            return DOWN;
        }
    }

    /** Cheap Flowable engine liveliness probe. */
    private String checkFlowable() {
        try {
            taskService.createTaskQuery().count();
            return UP;
        } catch (RuntimeException ex) {
            return DOWN;
        }
    }
}
