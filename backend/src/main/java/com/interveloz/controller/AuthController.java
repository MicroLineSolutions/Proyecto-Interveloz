package com.interveloz.controller;

import com.interveloz.dto.ApiError;
import com.interveloz.dto.ChangePasswordRequest;
import com.interveloz.security.JwtUtil;
import com.interveloz.service.AuthService;
import com.interveloz.service.TokenService;
import com.interveloz.service.UserService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final AuthService authService;
    private final UserService userService;
    private final TokenService tokenService;

    public AuthController(AuthenticationManager authenticationManager, JwtUtil jwtUtil, AuthService authService, UserService userService, TokenService tokenService) {
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.authService = authService;
        this.userService = userService;
        this.tokenService = tokenService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password())
            );
            UserDetails userDetails = (UserDetails) authentication.getPrincipal();
            var user = authService.findByEmail(userDetails.getUsername());
            List<String> permissions = userService.getUserPermissions(user.getId());
            
            TokenService.TokenPair tokenPair = tokenService.generateTokenPair(user, permissions);
            
            // Set refresh token as httpOnly cookie
            setRefreshTokenCookie(httpResponse, tokenPair.refreshToken(), jwtUtil.getRefreshExpirationMs());
            
            return ResponseEntity.ok(new LoginResponse(tokenPair.accessToken()));
        } catch (DisabledException | LockedException e) {
            return ResponseEntity.status(401).body(new ApiError(
                    java.time.Instant.now().toString(),
                    401,
                    "Unauthorized",
                    "Cuenta deshabilitada o bloqueada",
                    httpRequest.getRequestURI()
            ));
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body(new ApiError(
                    java.time.Instant.now().toString(),
                    401,
                    "Unauthorized",
                    "Credenciales inválidas",
                    httpRequest.getRequestURI()
            ));
        }
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(@RequestBody(required = false) RefreshRequest request, 
                                      HttpServletRequest httpRequest, 
                                      HttpServletResponse httpResponse) {
        // Get refresh token from cookie or request body
        String refreshToken = extractRefreshToken(request, httpRequest);
        
        if (refreshToken == null || refreshToken.isBlank()) {
            return ResponseEntity.status(401).body(new ApiError(
                    java.time.Instant.now().toString(),
                    401,
                    "Unauthorized",
                    "Refresh token requerido",
                    httpRequest.getRequestURI()
            ));
        }

        try {
            // Rotate refresh token (TokenService fetches user permissions internally)
            TokenService.TokenPair tokenPair = tokenService.rotateRefreshToken(refreshToken);
            
            // Set new refresh token as httpOnly cookie
            setRefreshTokenCookie(httpResponse, tokenPair.refreshToken(), jwtUtil.getRefreshExpirationMs());
            
            return ResponseEntity.ok(new RefreshResponse(tokenPair.accessToken()));
        } catch (IllegalArgumentException e) {
            // Clear cookie on invalid token
            clearRefreshTokenCookie(httpResponse);
            return ResponseEntity.status(401).body(new ApiError(
                    java.time.Instant.now().toString(),
                    401,
                    "Unauthorized",
                    e.getMessage(),
                    httpRequest.getRequestURI()
            ));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestBody(required = false) RefreshRequest request,
                                     HttpServletRequest httpRequest,
                                     HttpServletResponse httpResponse) {
        String refreshToken = extractRefreshToken(request, httpRequest);
        
        if (refreshToken != null && !refreshToken.isBlank()) {
            tokenService.revokeRefreshToken(refreshToken);
        }
        
        // Clear refresh token cookie
        clearRefreshTokenCookie(httpResponse);
        
        return ResponseEntity.noContent().build();
    }

    private String extractRefreshToken(RefreshRequest request, HttpServletRequest httpRequest) {
        // First try request body
        if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
            return request.refreshToken();
        }
        // Then try cookie from getCookies()
        Cookie[] cookies = httpRequest.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("refreshToken".equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        // Fallback: parse Cookie header directly (needed for MockMvc tests)
        String cookieHeader = httpRequest.getHeader("Cookie");
        if (cookieHeader != null) {
            for (String cookie : cookieHeader.split(";")) {
                String trimmed = cookie.trim();
                if (trimmed.startsWith("refreshToken=")) {
                    return trimmed.substring("refreshToken=".length());
                }
            }
        }
        return null;
    }

    private void setRefreshTokenCookie(HttpServletResponse response, String refreshToken, long expirationMs) {
        Cookie cookie = new Cookie("refreshToken", refreshToken);
        cookie.setHttpOnly(true);
        cookie.setSecure(false); // Set to true in production with HTTPS
        cookie.setPath("/api/auth");
        cookie.setMaxAge((int) (expirationMs / 1000));
        cookie.setAttribute("SameSite", "Strict");
        response.addCookie(cookie);
    }

    private void clearRefreshTokenCookie(HttpServletResponse response) {
        Cookie cookie = new Cookie("refreshToken", "");
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/api/auth");
        cookie.setMaxAge(0);
        cookie.setAttribute("SameSite", "Strict");
        response.addCookie(cookie);
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication, HttpServletRequest httpRequest) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(new ApiError(
                    java.time.Instant.now().toString(),
                    401,
                    "Unauthorized",
                    "Token inválido o ausente",
                    httpRequest.getRequestURI()
            ));
        }
        String email = authentication.getName();
        var user = authService.findByEmail(email);
        
        // Obtener nombre del rol si existe
        String roleName = null;
        UUID roleId = user.getRoleId();
        if (roleId != null) {
            try {
                var role = userService.findRoleById(roleId);
                if (role != null) {
                    roleName = role.getName();
                }
            } catch (Exception e) {
                // Ignorar si no se encuentra el rol
            }
        }
        
        return ResponseEntity.ok(new MeResponse(user.getId().toString(), user.getEmail(), user.getFullName(), roleId != null ? roleId.toString() : null, roleName));
    }

    @PostMapping("/change-password")
    @PreAuthorize("hasAuthority('USUARIOS_CAMBIAR_PASS_PROPIO')")
    public ResponseEntity<?> changePassword(Authentication authentication, @Valid @RequestBody ChangePasswordRequest request, HttpServletRequest httpRequest) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(new ApiError(
                    java.time.Instant.now().toString(),
                    401,
                    "Unauthorized",
                    "Token inválido o ausente",
                    httpRequest.getRequestURI()
            ));
        }
        String email = authentication.getName();
        var user = authService.findByEmail(email);
        try {
            userService.changePassword(user.getId(), request);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(400).body(new ApiError(
                    java.time.Instant.now().toString(),
                    400,
                    "Bad Request",
                    e.getMessage(),
                    httpRequest.getRequestURI()
            ));
        }
    }

    public record LoginRequest(String email, String password) {}
    public record LoginResponse(String token) {}
    public record RefreshRequest(String refreshToken) {}
    public record RefreshResponse(String accessToken) {}
    public record MeResponse(String id, String email, String fullName, String roleId, String roleName) {}
}