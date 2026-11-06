package com.interveloz.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

/** Parámetros de paginación, ordenación y filtrado para listado de usuarios. */
public record UserListRequest(
        @Min(value = 0, message = "Página debe ser >= 0")
        Integer page,

        @Min(value = 1, message = "Tamaño debe ser >= 1")
        @Max(value = 100, message = "Tamaño máximo es 100")
        Integer size,

        @Pattern(regexp = "^(email|fullName|enabled|createdAt)$", message = "Campo de ordenación inválido")
        String sortBy,

        @Pattern(regexp = "^(asc|desc)$", message = "Dirección de ordenación inválida (asc|desc)")
        String sortDir,

        String filterEmail,

        String filterName,

        Boolean filterEnabled,

        java.util.UUID filterRoleId
) {
    public int pageOrDefault() {
        return page != null ? page : 0;
    }

    public int sizeOrDefault() {
        return size != null ? size : 10;
    }

    public String sortByOrDefault() {
        return sortBy != null ? sortBy : "createdAt";
    }

    public String sortDirOrDefault() {
        return sortDir != null ? sortDir : "desc";
    }
}