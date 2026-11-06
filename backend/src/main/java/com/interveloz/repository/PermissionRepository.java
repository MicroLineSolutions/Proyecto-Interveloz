package com.interveloz.repository;

import com.interveloz.entity.Permission;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, UUID> {

    Optional<Permission> findByCode(String code);

    List<Permission> findAllByOrderByScreenAscActionAsc();

    @Query("SELECT p FROM Permission p ORDER BY p.screen ASC, p.action ASC")
    List<Permission> findAllOrderedByScreenAndAction();
}