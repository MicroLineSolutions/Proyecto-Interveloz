package com.interveloz.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

/** Request para acciones masivas (LOCK/UNLOCK). */
public record BulkActionRequest(
        @NotEmpty(message = "Debe seleccionar al menos un usuario")
        List<UUID> userIds,

        @NotNull(message = "Acción es obligatoria")
        Action action
) {
    public enum Action {
        LOCK,
        UNLOCK
    }
}