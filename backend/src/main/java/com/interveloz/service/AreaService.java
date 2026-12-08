package com.interveloz.service;

import com.interveloz.dto.AreaDto;
import com.interveloz.dto.CreateAreaRequest;
import com.interveloz.dto.UpdateAreaRequest;
import com.interveloz.dto.UserAreaAssignmentDto;

import java.util.List;
import java.util.UUID;

public interface AreaService {

    AreaDto create(CreateAreaRequest request);

    List<AreaDto> findAll();

    List<AreaDto> findAllEnabled();

    AreaDto findById(UUID id);

    AreaDto update(UUID id, UpdateAreaRequest request);

    void delete(UUID id);

    List<UserAreaAssignmentDto> getUserAssignments(UUID areaId);

    UserAreaAssignmentDto assignUserToArea(UUID areaId, UUID userId);

    void removeUserFromArea(UUID areaId, UUID userId);

    List<AreaDto> findAreasByUserId(UUID userId);

    List<AreaDto> findAreasByUserEmail(String email);
}