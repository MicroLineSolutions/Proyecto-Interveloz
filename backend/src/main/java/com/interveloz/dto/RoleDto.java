package com.interveloz.dto;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

/** DTO de rol para listado y detalle. */
public record RoleDto(
        UUID id,
        String name,
        String description,
        Instant createdAt,
        Instant updatedAt,
        Set<PermissionDto> permissions
) {}