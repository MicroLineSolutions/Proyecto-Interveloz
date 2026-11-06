package com.interveloz.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Request para crear un nuevo usuario. */
public record CreateUserRequest(
        @Email(message = "Email inválido")
        @NotBlank(message = "Email es obligatorio")
        String email,

        @NotBlank(message = "Contraseña es obligatoria")
        @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).{8,}$",
                message = "La contraseña debe contener: mayúscula, minúscula, número, símbolo (@$!%*?&) y mínimo 8 caracteres"
        )
        String password,

        @NotBlank(message = "Nombre completo es obligatorio")
        @Size(max = 255, message = "Nombre completo no puede exceder 255 caracteres")
        String fullName,

        UUID roleId
) {
}