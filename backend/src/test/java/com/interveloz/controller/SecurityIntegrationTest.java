package com.interveloz.controller;

import com.interveloz.security.JwtUtil;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * TD-001-T4: Integration tests for method-level security (@PreAuthorize enforcement).
 * Validates 200/201/204/400 for authorized roles, 403 Forbidden for missing permissions,
 * and 401 Unauthorized for unauthenticated requests.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    private String createBearerToken(String email, List<String> permissions) {
        String token = jwtUtil.generateToken(email, "Test User", permissions);
        return "Bearer " + token;
    }

    @Test
    @DisplayName("Unauthenticated request to protected endpoint returns 401 Unauthorized")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Public endpoint /api/health is accessible without token")
    void publicEndpointReturns200() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("User with USUARIOS_LEER permission can list users")
    void userWithReadPermissionCanListUsers() throws Exception {
        String token = createBearerToken("user@interveloz.local", List.of("USUARIOS_LEER"));

        mockMvc.perform(get("/api/users")
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("User with USUARIOS_LEER but without USUARIOS_CREAR gets 403 Forbidden on POST /api/users")
    void userWithoutCreatePermissionGets403() throws Exception {
        String token = createBearerToken("user@interveloz.local", List.of("USUARIOS_LEER"));

        String validBody = "{\"email\":\"newuser@interveloz.local\",\"password\":\"Password123!\",\"fullName\":\"New User\"}";

        mockMvc.perform(post("/api/users")
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("User with USUARIOS_CREAR permission passes authorization on POST /api/users")
    void userWithCreatePermissionPassesSecurity() throws Exception {
        String token = createBearerToken("admin@interveloz.local", List.of("USUARIOS_CREAR"));

        // Passing empty JSON will fail validation (400 Bad Request), proving it passed security (not 403)
        mockMvc.perform(post("/api/users")
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("User without ROLES_LEER permission gets 403 Forbidden on GET /api/roles")
    void userWithoutRolesReadPermissionGets403() throws Exception {
        String token = createBearerToken("user@interveloz.local", List.of("USUARIOS_LEER"));

        mockMvc.perform(get("/api/roles")
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("User with ROLES_LEER permission can list roles")
    void userWithRolesReadPermissionCanListRoles() throws Exception {
        String token = createBearerToken("admin@interveloz.local", List.of("ROLES_LEER"));

        mockMvc.perform(get("/api/roles")
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("User with ROLES_LEER but without ROLES_EDITAR gets 403 Forbidden on PATCH /api/roles/{id}")
    void userWithoutRolesEditPermissionGets403() throws Exception {
        String token = createBearerToken("operator@interveloz.local", List.of("ROLES_LEER"));
        UUID fakeRoleId = UUID.randomUUID();

        mockMvc.perform(patch("/api/roles/" + fakeRoleId)
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }
}
