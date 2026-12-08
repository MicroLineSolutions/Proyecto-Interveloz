package com.interveloz.repository;

import com.interveloz.entity.Area;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AreaRepository extends JpaRepository<Area, UUID> {

    Optional<Area> findByName(String name);

    @Query("SELECT a FROM Area a WHERE a.enabled = true ORDER BY a.name ASC")
    List<Area> findAllEnabled();

    @Query("SELECT a FROM Area a JOIN UserArea ua ON a.id = ua.areaId WHERE ua.userId = :userId AND a.enabled = true ORDER BY a.name ASC")
    List<Area> findEnabledAreasByUserId(@Param("userId") UUID userId);

    boolean existsByNameAndIdNot(String name, UUID id);

    boolean existsByName(String name);
}