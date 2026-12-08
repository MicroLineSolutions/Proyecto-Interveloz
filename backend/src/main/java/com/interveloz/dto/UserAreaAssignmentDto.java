package com.interveloz.dto;

import java.util.UUID;

public record UserAreaAssignmentDto(
    UUID userId,
    UUID areaId
) {}