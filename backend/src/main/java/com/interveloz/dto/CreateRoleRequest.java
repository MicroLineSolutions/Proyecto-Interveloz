package com.interveloz.dto;

/** Request para crear un rol. */
public record CreateRoleRequest(
        String name,
        String description
) {}