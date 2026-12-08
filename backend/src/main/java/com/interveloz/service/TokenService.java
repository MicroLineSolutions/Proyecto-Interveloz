package com.interveloz.service;

import com.interveloz.entity.RefreshToken;
import com.interveloz.entity.User;
import com.interveloz.repository.RefreshTokenRepository;
import com.interveloz.repository.RolePermissionRepository;
import com.interveloz.repository.UserRepository;
import com.interveloz.security.JwtUtil;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class TokenService {

    private final JwtUtil jwtUtil;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final long refreshExpirationMs;

    public TokenService(JwtUtil jwtUtil,
                        RefreshTokenRepository refreshTokenRepository,
                        UserRepository userRepository,
                        RolePermissionRepository rolePermissionRepository,
                        BCryptPasswordEncoder passwordEncoder,
                        @org.springframework.beans.factory.annotation.Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.jwtUtil = jwtUtil;
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public record TokenPair(String accessToken, String refreshToken) {}

    @Transactional
    public TokenPair generateTokenPair(User user, List<String> permissions) {
        String accessToken = jwtUtil.generateToken(user.getEmail(), user.getFullName(), permissions);

        // Generate opaque refresh token (random string)
        String rawRefreshToken = generateOpaqueToken();
        String tokenHash = passwordEncoder.encode(rawRefreshToken);
        String tokenLookup = computeTokenLookup(rawRefreshToken);

        Instant now = Instant.now();
        Instant expiresAt = now.plusMillis(refreshExpirationMs);

        RefreshToken refreshToken = new RefreshToken(user.getId(), tokenHash, tokenLookup, expiresAt);
        refreshTokenRepository.save(refreshToken);

        return new TokenPair(accessToken, rawRefreshToken);
    }

    @Transactional
    public TokenPair rotateRefreshToken(String rawRefreshToken) {
        // Compute token lookup (SHA-256 of raw token's BCrypt hash equivalent - we need to find the token by lookup)
        // First, we need to find the token. Since we store token_lookup = SHA-256(token_hash),
        // we need to hash the raw token with BCrypt first, then SHA-256 that.
        // But we don't know the BCrypt hash upfront. Instead, we store token_lookup = SHA-256(raw_token) directly.
        // Let me change the approach: token_lookup = SHA-256 of raw token.
        
        String tokenLookup = computeTokenLookup(rawRefreshToken);

        Optional<RefreshToken> optionalToken = refreshTokenRepository.findByTokenLookup(tokenLookup);
        if (optionalToken.isEmpty()) {
            throw new IllegalArgumentException("Refresh token no válido");
        }

        RefreshToken oldToken = optionalToken.get();

        // Verify the token hash matches (BCrypt verification)
        if (!passwordEncoder.matches(rawRefreshToken, oldToken.getTokenHash())) {
            throw new IllegalArgumentException("Refresh token no válido");
        }

        if (!oldToken.isValid()) {
            // If token is expired or revoked, revoke all tokens for this user (potential theft)
            refreshTokenRepository.revokeAllForUser(oldToken.getUserId(), Instant.now());
            throw new IllegalArgumentException("Refresh token expirado o revocado");
        }

        // Check if this token was already used (rotation reuse detection)
        if (oldToken.getReplacedByTokenId() != null) {
            // Token reuse detected - revoke all tokens for this user
            refreshTokenRepository.revokeAllForUser(oldToken.getUserId(), Instant.now());
            throw new IllegalArgumentException("Reutilización de refresh token detectada - sesión revocada");
        }

        // Fetch user for new access token
        User user = userRepository.findById(oldToken.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

        // Get user permissions from role
        List<String> permissions = getUserPermissions(user.getRoleId());

        // Revoke old token and link to new one
        oldToken.setRevokedAt(Instant.now());

        // Generate new token pair
        String newAccessToken = jwtUtil.generateToken(user.getEmail(), user.getFullName(), permissions);
        String newRawRefreshToken = generateOpaqueToken();
        String newTokenHash = passwordEncoder.encode(newRawRefreshToken);

        Instant now = Instant.now();
        Instant newExpiresAt = now.plusMillis(refreshExpirationMs);

        RefreshToken newRefreshToken = new RefreshToken(user.getId(), newTokenHash, newExpiresAt);
        newRefreshToken.setReplacedByTokenId(oldToken.getId());
        refreshTokenRepository.save(newRefreshToken);

        // Update old token's replaced_by_token_id
        oldToken.setReplacedByTokenId(newRefreshToken.getId());
        refreshTokenRepository.save(oldToken);

        return new TokenPair(newAccessToken, newRawRefreshToken);
    }

    private List<String> getUserPermissions(UUID roleId) {
        if (roleId == null) {
            return List.of();
        }
        return rolePermissionRepository.findByRoleId(roleId).stream()
                .map(rp -> rp.getPermission().getCode())
                .toList();
    }

    // Deprecated: kept for backward compatibility if needed
    @Deprecated
    @Transactional
    public TokenPair rotateRefreshTokenWithPermissions(String rawRefreshToken, List<String> permissions) {
        return rotateRefreshToken(rawRefreshToken);
    }

    @Transactional
    public void revokeRefreshToken(String rawRefreshToken) {
        String tokenLookup = computeTokenLookup(rawRefreshToken);
        refreshTokenRepository.findByTokenLookup(tokenLookup)
                .ifPresent(token -> {
                    if (passwordEncoder.matches(rawRefreshToken, token.getTokenHash())) {
                        token.setRevokedAt(Instant.now());
                        refreshTokenRepository.save(token);
                    }
                });
    }

    @Transactional
    public int revokeAllForUser(UUID userId) {
        return refreshTokenRepository.revokeAllForUser(userId, Instant.now());
    }

    @Transactional
    public int deleteExpiredTokens() {
        return refreshTokenRepository.deleteExpired(Instant.now());
    }

    private String generateOpaqueToken() {
        return UUID.randomUUID().toString() + UUID.randomUUID().toString();
    }

    private String computeTokenLookup(String rawToken) {
        try {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private String hashToken(String rawToken) {
        return passwordEncoder.encode(rawToken);
    }

    private boolean matches(String rawToken, String hashedToken) {
        return passwordEncoder.matches(rawToken, hashedToken);
    }
}