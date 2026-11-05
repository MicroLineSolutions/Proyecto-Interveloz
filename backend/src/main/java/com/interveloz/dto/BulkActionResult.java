package com.interveloz.dto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Resultado de una acción masiva. */
public record BulkActionResult(
        List<UUID> successful,
        Map<UUID, String> failed
) {
}