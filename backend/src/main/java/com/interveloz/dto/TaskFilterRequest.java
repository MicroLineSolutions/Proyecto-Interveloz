package com.interveloz.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record TaskFilterRequest(
    List<String> statuses,
    UUID areaId,
    UUID assigneeId,
    UUID creatorId,
    LocalDate dueDateFrom,
    LocalDate dueDateTo,
    Boolean completedOnly,
    Boolean overdueOnly,
    String objectType,
    String objectId
) {}