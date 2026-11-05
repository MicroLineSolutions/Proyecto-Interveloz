package com.interveloz.dto;

import java.util.List;

/** Respuesta paginada de listado de usuarios. */
public record UserListResponse(
        List<UserDto> users,
        long total,
        int page,
        int size,
        int totalPages
) {
}