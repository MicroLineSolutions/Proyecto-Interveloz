package com.interveloz.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.interveloz.dto.ApiError;
import com.interveloz.entity.RefreshToken;
import com.interveloz.repository.RefreshTokenRepository;
import com.interveloz.security.JwtUtil;
import com.interveloz.service.AuthService;
import com.interveloz.service.TokenService;
import com.interveloz.service.UserService;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * TD-002-T8: Integration tests for JWT Refresh Token flow.
 * Validates: login → access expires → refresh → request success; logout → refresh fails; revocation → access denied.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private UserService userService;

    @Autowired
    private AuthService authService;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private EntityManager entityManager;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private String createExpiredAccessToken(String email, String fullName, List<String> permissions) {
        // Use reflection or create a token with past expiration
        // For testing, we'll use JwtUtil with a very short expiration
        // But JwtUtil uses configured expiration. Let's manually create an expired token.
        io.jsonwebtoken.JwtBuilder builder = io.jsonwebtoken.Jwts.builder()
                .subject(email)
                .claim("fullName", fullName)
                .claim("permissions", permissions)
                .id(UUID.randomUUID().toString())
                .issuedAt(java.util.Date.from(Instant.now().minusSeconds(3600)))
                .expiration(java.util.Date.from(Instant.now().minusSeconds(1800)))
                .signWith(jwtUtil.getSigningKey());
        return builder.compact();
    }

    private com.interveloz.entity.User getAdminUser() {
        return authService.findByEmail("admin@interveloz.local");
    }

    private List<String> getAdminPermissions() {
        return userService.getUserPermissions(getAdminUser().getId());
    }

    private record LoginResponse(String token) {}

    private String extractAccessToken(MvcResult result) throws Exception {
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("token").asText();
    }

    private String extractRefreshCookie(MvcResult result) {
        String setCookie = result.getResponse().getHeader("Set-Cookie");
        if (setCookie == null) return null;
        // Set-Cookie format: refreshToken=value; Path=/api/auth; HttpOnly; SameSite=Strict; Max-Age=604800
        // Find the refreshToken cookie value
        int idx = setCookie.indexOf("refreshToken=");
        if (idx < 0) return null;
        int start = idx + "refreshToken=".length();
        int end = setCookie.indexOf(';', start);
        if (end < 0) end = setCookie.length();
        return "refreshToken=" + setCookie.substring(start, end);
    }

    private String extractRefreshTokenValue(String cookieHeader) {
        if (cookieHeader == null) return null;
        for (String cookie : cookieHeader.split(";")) {
            String trimmed = cookie.trim();
            if (trimmed.startsWith("refreshToken=")) {
                return trimmed.substring("refreshToken=".length());
            }
        }
        return null;
    }

    @Test
    @DisplayName("Login returns access token and sets refresh token cookie")
    void loginReturnsAccessTokenAndSetsCookie() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(cookie().exists("refreshToken"))
                .andReturn();

        String accessToken = extractAccessToken(result);
        assertThat(accessToken).isNotBlank();
    }

    @Test
    @DisplayName("Refresh endpoint returns new access token and rotates refresh token")
    void refreshReturnsNewAccessTokenAndRotatesCookie() throws Exception {
        // First login
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("refreshToken"))
                .andReturn();

        String firstAccessToken = extractAccessToken(loginResult);
        Cookie firstRefreshCookie = loginResult.getResponse().getCookie("refreshToken");
        assertThat(firstRefreshCookie).isNotNull();

        // Call refresh with the cookie using MockMvc's cookie method
        MvcResult refreshResult = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(firstRefreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").exists())
                .andExpect(cookie().exists("refreshToken"))
                .andReturn();

        String newAccessToken = extractRefreshResponseAccessToken(refreshResult);
        Cookie newRefreshCookie = refreshResult.getResponse().getCookie("refreshToken");

        // New access token should be different
        assertThat(newAccessToken).isNotEqualTo(firstAccessToken);
        // New refresh cookie should be different (rotation)
        assertThat(newRefreshCookie.getValue()).isNotEqualTo(firstRefreshCookie.getValue());
    }

    private String extractRefreshResponseAccessToken(MvcResult result) throws Exception {
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("accessToken").asText();
    }

    @Test
    @DisplayName("Expired access token with valid refresh token allows request after refresh")
    void expiredAccessTokenWithValidRefreshAllowsRequestAfterRefresh() throws Exception {
        // Login to get tokens
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();

        Cookie refreshCookie = loginResult.getResponse().getCookie("refreshToken");
        assertThat(refreshCookie).isNotNull();

        // Create an expired access token manually
        var adminUser = getAdminUser();
        String expiredToken = createExpiredAccessToken(adminUser.getEmail(), adminUser.getFullName(), getAdminPermissions());

        // Request with expired token should fail with 401
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredToken)
                        .cookie(refreshCookie))
                .andExpect(status().isUnauthorized());

        // Now refresh should work and give new access token
        MvcResult refreshResult = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").exists())
                .andReturn();

        String newAccessToken = extractRefreshResponseAccessToken(refreshResult);
        Cookie newRefreshCookie = refreshResult.getResponse().getCookie("refreshToken");
        assertThat(newRefreshCookie).isNotNull();

        // Use new access token to access protected endpoint
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + newAccessToken)
                        .cookie(newRefreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@interveloz.local"));
    }

    @Test
    @DisplayName("Logout revokes refresh token and clears cookie")
    void logoutRevokesRefreshTokenAndClearsCookie() throws Exception {
        // Login
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();

        Cookie refreshCookie = loginResult.getResponse().getCookie("refreshToken");
        assertThat(refreshCookie).isNotNull();

        // Logout
        mockMvc.perform(post("/api/auth/logout")
                        .cookie(refreshCookie))
                .andExpect(status().isNoContent())
                .andReturn();

        // Refresh with old cookie should fail
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Refresh token rotation detects reuse and revokes all user tokens")
    void refreshTokenReuseDetectionRevokesAllTokens() throws Exception {
        // Login
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();

        Cookie refreshCookie = loginResult.getResponse().getCookie("refreshToken");
        assertThat(refreshCookie).isNotNull();

        // First refresh - should work
        MvcResult firstRefresh = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isOk())
                .andReturn();

        Cookie newRefreshCookie = firstRefresh.getResponse().getCookie("refreshToken");
        assertThat(newRefreshCookie).isNotNull();

        // Try to reuse the OLD refresh token (should fail and revoke all)
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isUnauthorized());

        // Even the new refresh token should now be revoked
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(newRefreshCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Admin revocation of all user tokens invalidates refresh tokens")
    void adminRevocationInvalidatesRefreshTokens() throws Exception {
        // Login as admin
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();

        String accessToken = extractAccessToken(loginResult);
        Cookie refreshCookie = loginResult.getResponse().getCookie("refreshToken");
        assertThat(refreshCookie).isNotNull();

        // Get user ID
        MvcResult meResult = mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andReturn();

        // Admin revokes all tokens for this user (simulate via TokenService)
        UUID userId = UUID.fromString(objectMapper.readTree(meResult.getResponse().getContentAsString()).get("id").asText());
        tokenService.revokeAllForUser(userId);
        entityManager.flush();
        entityManager.clear();

        // Refresh should now fail
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Access token with valid permissions accesses protected endpoints")
    void validAccessTokenAccessesProtectedEndpoints() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@interveloz.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();

        String accessToken = extractAccessToken(loginResult);

        // Access protected endpoint
        mockMvc.perform(get("/api/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Refresh endpoint without cookie or body returns 401")
    void refreshWithoutTokenReturns401() throws Exception {
        mockMvc.perform(post("/api/auth/refresh"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Refresh token requerido"));
    }
}