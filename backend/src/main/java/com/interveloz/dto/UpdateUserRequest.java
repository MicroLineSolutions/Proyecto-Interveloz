package com.interveloz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Request para actualizar un usuario (campos opcionales). */
public record UpdateUserRequest(
        @Size(max = 255, message = "Nombre completo no puede exceder 255 caracteres")
        String fullName,

        Boolean enabled
) {
}