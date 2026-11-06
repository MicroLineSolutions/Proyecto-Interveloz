package com.interveloz.dto;

import java.time.Instant;
import java.util.UUID;

/** DTO de respuesta para usuario (sin password hash). */
public record UserDto(
        UUID id,
        String email,
        String fullName,
        boolean enabled,
        UUID roleId,
        Instant createdAt,
        Instant updatedAt
) {
}