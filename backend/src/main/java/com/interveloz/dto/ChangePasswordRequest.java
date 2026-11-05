package com.interveloz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request para cambio de contraseña (individual).
 *  - currentPassword es obligatorio solo para cambio autogestionado (self-service).
 *  - Para cambio por admin sobre otro usuario, se omite.
 */
public record ChangePasswordRequest(
        String currentPassword,

        @NotBlank(message = "Nueva contraseña es obligatoria")
        @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).{8,}$",
                message = "La contraseña debe contener: mayúscula, minúscula, número, símbolo (@$!%*?&) y mínimo 8 caracteres"
        )
        String newPassword
) {
}