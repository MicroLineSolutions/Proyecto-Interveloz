package com.interveloz.dto;

import java.util.UUID;

/** DTO de permiso para lectura (catálogo). */
public record PermissionDto(
        UUID id,
        String code,
        String screen,
        String action,
        String description,
        boolean isSystem
) {}