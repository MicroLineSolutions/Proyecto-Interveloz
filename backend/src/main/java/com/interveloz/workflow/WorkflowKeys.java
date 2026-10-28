package com.interveloz.workflow;

/**
 * BPMN-facing constants live here so business services do not import Flowable
 * classes directly (decoupling per S6).
 */
public final class WorkflowKeys {

    /** Process key of the stage 1 technical demo process (S10). */
    public static final String DEMO_REVIEW_PROCESS_KEY = "demoReview";

    private WorkflowKeys() {
    }
}
