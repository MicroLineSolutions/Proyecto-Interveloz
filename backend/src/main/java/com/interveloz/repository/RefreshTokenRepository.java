package com.interveloz.repository;

import com.interveloz.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenLookup(String tokenLookup);

    @Query("""
            SELECT rt FROM RefreshToken rt
            WHERE rt.userId = :userId
            AND rt.revokedAt IS NULL
            AND rt.expiresAt > :now
            ORDER BY rt.createdAt DESC
            """)
    List<RefreshToken> findActiveByUserId(@Param("userId") UUID userId, @Param("now") Instant now);

    @Query("""
            SELECT rt FROM RefreshToken rt
            WHERE rt.userId = :userId
            AND rt.revokedAt IS NULL
            """)
    List<RefreshToken> findUnrevokedByUserId(@Param("userId") UUID userId);

    @Query("""
            SELECT rt FROM RefreshToken rt
            WHERE rt.replacedByTokenId = :tokenId
            """)
    Optional<RefreshToken> findByReplacedByTokenId(@Param("tokenId") UUID tokenId);

    @Modifying
    @Transactional
    @Query("""
            UPDATE RefreshToken rt
            SET rt.revokedAt = :now
            WHERE rt.userId = :userId
            AND rt.revokedAt IS NULL
            """)
    int revokeAllForUser(@Param("userId") UUID userId, @Param("now") Instant now);

    @Modifying
    @Transactional
    @Query("""
            UPDATE RefreshToken rt
            SET rt.revokedAt = :now
            WHERE rt.id = :tokenId
            AND rt.revokedAt IS NULL
            """)
    int revokeById(@Param("tokenId") UUID tokenId, @Param("now") Instant now);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM RefreshToken rt
            WHERE rt.expiresAt < :now
            """)
    int deleteExpired(@Param("now") Instant now);
}