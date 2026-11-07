package com.interveloz.controller;

import com.interveloz.dto.ApiError;
import com.interveloz.dto.ChangePasswordRequest;
import com.interveloz.security.JwtUtil;
import com.interveloz.service.AuthService;
import com.interveloz.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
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

    public AuthController(AuthenticationManager authenticationManager, JwtUtil jwtUtil, AuthService authService, UserService userService) {
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password())
            );
            UserDetails userDetails = (UserDetails) authentication.getPrincipal();
            var user = authService.findByEmail(userDetails.getUsername());
            List<String> permissions = userService.getUserPermissions(user.getId());
            String token = jwtUtil.generateToken(user.getEmail(), user.getFullName(), permissions);
            return ResponseEntity.ok(new LoginResponse(token));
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
    public record MeResponse(String id, String email, String fullName, String roleId, String roleName) {}
}