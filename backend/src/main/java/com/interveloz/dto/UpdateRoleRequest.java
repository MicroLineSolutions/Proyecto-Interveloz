package com.interveloz.dto;

/** Request para actualizar un rol (nombre y descripción). */
public record UpdateRoleRequest(
        String name,
        String description
) {}