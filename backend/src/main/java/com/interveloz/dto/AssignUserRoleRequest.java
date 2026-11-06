package com.interveloz.dto;

import java.util.UUID;

/** Request para asignar rol a un usuario. */
public record AssignUserRoleRequest(
        UUID roleId
) {}