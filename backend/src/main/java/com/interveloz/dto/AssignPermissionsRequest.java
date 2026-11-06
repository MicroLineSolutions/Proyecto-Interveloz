package com.interveloz.dto;

import java.util.Set;
import java.util.UUID;

/** Request para asignar permisos a un rol. */
public record AssignPermissionsRequest(
        Set<UUID> permissionIds
) {}