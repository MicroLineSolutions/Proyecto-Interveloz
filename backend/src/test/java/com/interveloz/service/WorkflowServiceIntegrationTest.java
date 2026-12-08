package com.interveloz.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;

import org.flowable.engine.RuntimeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import com.interveloz.dto.CompleteTaskResponse;
import com.interveloz.dto.FlowableTaskDto;
import com.interveloz.dto.StartProcessResponse;
import com.interveloz.workflow.WorkflowKeys;

/**
 * S11: full demo lifecycle on the test profile (in-memory H2, Flowable schema
 * update on): start instance -> find exactly 1 active task -> complete it ->
 * the process instance has ended.
 */
@SpringBootTest
@ActiveProfiles("test")
class WorkflowServiceIntegrationTest {

    @Autowired
    private WorkflowService workflowService;

    @Autowired
    private RuntimeService runtimeService;

    @Test
    void demoReviewLifecycleStartsFindsOneTaskCompletesAndProcessEnds() {
        StartProcessResponse started = workflowService.startProcess(
            WorkflowKeys.DEMO_REVIEW_PROCESS_KEY,
            Map.of("requestedBy", "integration-test")
        );
        assertNotNull(started.instanceId());
        assertEquals(WorkflowKeys.DEMO_REVIEW_PROCESS_KEY, started.processKey());

        List<FlowableTaskDto> tasks = workflowService.listActiveTasks();
        assertEquals(1, tasks.size());
        FlowableTaskDto task = tasks.get(0);
        assertEquals(started.instanceId(), task.processInstanceId());
        assertEquals("Review request", task.name());
        assertEquals(WorkflowKeys.DEMO_REVIEW_PROCESS_KEY, task.processKey());

        CompleteTaskResponse completed = workflowService.completeTask(
            task.id(),
            Map.of("approved", true)
        );
        assertEquals(task.id(), completed.taskId());
        assertTrue(completed.completed());
        assertTrue(completed.processEnded());

        assertEquals(0L, runtimeService.createProcessInstanceQuery()
            .processInstanceId(started.instanceId())
            .count());
        assertEquals(0, workflowService.listActiveTasks().size());
    }
}