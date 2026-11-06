package com.interveloz.repository;

import com.interveloz.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, java.util.UUID> {

    Optional<User> findByEmail(String email);

    @Query("""
            SELECT u FROM User u
            WHERE (:email IS NULL OR u.email LIKE %:email%)
              AND (:name IS NULL OR u.fullName LIKE %:name%)
              AND (:enabled IS NULL OR u.enabled = :enabled)
              AND (:roleId IS NULL OR u.roleId = :roleId)
            ORDER BY u.createdAt DESC
            """)
    Page<User> findAllWithFilters(String email, String name, Boolean enabled, UUID roleId, Pageable pageable);

    boolean existsByEmail(String email);

    List<User> findByRoleId(UUID roleId);
}