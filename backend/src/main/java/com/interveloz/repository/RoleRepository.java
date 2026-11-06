package com.interveloz.repository;

import com.interveloz.entity.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoleRepository extends JpaRepository<Role, UUID> {

    Optional<Role> findByName(String name);

    @Query("""
            SELECT r FROM Role r
            WHERE (:name IS NULL OR r.name LIKE %:name%)
            ORDER BY r.name ASC
            """)
    Page<Role> findAllWithFilters(String name, Pageable pageable);

    boolean existsByName(String name);

    @Query("SELECT COUNT(u) FROM User u WHERE u.roleId = :roleId")
    long countUsersByRoleId(UUID roleId);
}