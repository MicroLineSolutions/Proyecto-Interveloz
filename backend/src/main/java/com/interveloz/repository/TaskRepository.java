package com.interveloz.repository;

import com.interveloz.entity.Task;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

    List<Task> findByAssigneeIdOrderByCreatedAtAsc(UUID assigneeId);

    List<Task> findByAssigneeIdOrderByCreatedAtDesc(UUID assigneeId);

    List<Task> findByCreatorIdOrderByCreatedAtAsc(UUID creatorId);

    List<Task> findByAreaIdOrderByCreatedAtAsc(UUID areaId);

    List<Task> findByStatusOrderByCreatedAtAsc(String status);

    Page<Task> findByAssigneeId(UUID assigneeId, Pageable pageable);

    Page<Task> findByAreaId(UUID areaId, Pageable pageable);

    @Query("SELECT t FROM Task t WHERE t.assigneeId = :userId AND t.status IN :statuses ORDER BY t.createdAt ASC")
    List<Task> findByAssigneeIdAndStatusIn(@Param("userId") UUID userId, @Param("statuses") List<String> statuses);

    @Query("SELECT t FROM Task t WHERE t.areaId IN :areaIds AND t.status IN :statuses ORDER BY t.createdAt ASC")
    List<Task> findByAreaIdsAndStatusIn(@Param("areaIds") List<UUID> areaIds, @Param("statuses") List<String> statuses);

    @Query("SELECT t FROM Task t WHERE (t.assigneeId = :userId OR t.creatorId = :userId) AND t.status IN :statuses ORDER BY t.createdAt ASC")
    List<Task> findByUserIdAndStatusIn(@Param("userId") UUID userId, @Param("statuses") List<String> statuses);

    @Query("SELECT t FROM Task t WHERE t.objectType = :objectType AND t.objectId = :objectId ORDER BY t.createdAt DESC")
    List<Task> findByObjectTypeAndObjectId(@Param("objectType") String objectType, @Param("objectId") String objectId);

    @Query("SELECT t FROM Task t WHERE t.flowableTaskId = :flowableTaskId")
    Optional<Task> findByFlowableTaskId(@Param("flowableTaskId") String flowableTaskId);

    @Query("SELECT t FROM Task t WHERE t.processInstanceId = :processInstanceId ORDER BY t.createdAt ASC")
    List<Task> findByProcessInstanceId(@Param("processInstanceId") String processInstanceId);

    @Query("SELECT t FROM Task t WHERE t.dueDate IS NOT NULL AND t.dueDate >= :start AND t.dueDate <= :end ORDER BY t.dueDate ASC")
    List<Task> findByDueDateBetween(@Param("start") java.time.Instant start, @Param("end") java.time.Instant end);

    @Query("SELECT t FROM Task t WHERE t.dueDate IS NOT NULL AND t.dueDate <= :today AND t.status != 'COMPLETED' ORDER BY t.dueDate ASC")
    List<Task> findOverdueTasks(@Param("today") java.time.Instant today);

    long countByAssigneeIdAndStatus(UUID assigneeId, String status);

    long countByAreaIdAndStatus(UUID areaId, String status);

    long countByAssigneeIdAndStatusIn(UUID assigneeId, List<String> statuses);
}