package com.interveloz.repository;

import com.interveloz.entity.UserArea;
import com.interveloz.entity.UserAreaId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserAreaRepository extends JpaRepository<UserArea, UserAreaId> {

    List<UserArea> findByUserId(UUID userId);

    List<UserArea> findByAreaId(UUID areaId);

    Optional<UserArea> findByUserIdAndAreaId(UUID userId, UUID areaId);

    @Query("SELECT ua.areaId FROM UserArea ua WHERE ua.userId = :userId")
    List<UUID> findAreaIdsByUserId(@Param("userId") UUID userId);

    @Query("SELECT ua.userId FROM UserArea ua WHERE ua.areaId = :areaId")
    List<UUID> findUserIdsByAreaId(@Param("areaId") UUID areaId);

    void deleteByUserId(UUID userId);

    void deleteByAreaId(UUID areaId);
}