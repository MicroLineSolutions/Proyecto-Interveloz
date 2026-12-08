package com.interveloz.service;

import com.interveloz.dto.AreaDto;
import com.interveloz.dto.CreateAreaRequest;
import com.interveloz.dto.UpdateAreaRequest;
import com.interveloz.dto.UserAreaAssignmentDto;
import com.interveloz.entity.Area;
import com.interveloz.entity.User;
import com.interveloz.entity.UserArea;
import com.interveloz.exception.NotFoundException;
import com.interveloz.repository.AreaRepository;
import com.interveloz.repository.UserAreaRepository;
import com.interveloz.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class AreaServiceImpl implements AreaService {

    private final AreaRepository areaRepository;
    private final UserAreaRepository userAreaRepository;
    private final UserRepository userRepository;

    public AreaServiceImpl(AreaRepository areaRepository, UserAreaRepository userAreaRepository, UserRepository userRepository) {
        this.areaRepository = areaRepository;
        this.userAreaRepository = userAreaRepository;
        this.userRepository = userRepository;
    }

    @Override
    public AreaDto create(CreateAreaRequest request) {
        if (areaRepository.existsByName(request.name())) {
            throw new IllegalArgumentException("Area with name '" + request.name() + "' already exists");
        }
        Area area = new Area(request.name(), request.description());
        Area saved = areaRepository.save(area);
        return toDto(saved);
    }

    @Override
    public List<AreaDto> findAll() {
        return areaRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<AreaDto> findAllEnabled() {
        return areaRepository.findAllEnabled().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public AreaDto findById(UUID id) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Area not found with id: " + id));
        return toDto(area);
    }

    @Override
    public AreaDto update(UUID id, UpdateAreaRequest request) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Area not found with id: " + id));

        if (!area.getName().equals(request.name()) && areaRepository.existsByNameAndIdNot(request.name(), id)) {
            throw new IllegalArgumentException("Area with name '" + request.name() + "' already exists");
        }

        area.setName(request.name());
        area.setDescription(request.description());
        if (request.enabled() != null) {
            area.setEnabled(request.enabled());
        }
        Area saved = areaRepository.save(area);
        return toDto(saved);
    }

    @Override
    public void delete(UUID id) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Area not found with id: " + id));
        // Remove all user-area associations first
        userAreaRepository.deleteByAreaId(id);
        areaRepository.delete(area);
    }

    @Override
    public List<UserAreaAssignmentDto> getUserAssignments(UUID areaId) {
        if (!areaRepository.existsById(areaId)) {
            throw new NotFoundException("Area not found with id: " + areaId);
        }
        return userAreaRepository.findByAreaId(areaId).stream()
                .map(ua -> new UserAreaAssignmentDto(ua.getUserId(), ua.getAreaId()))
                .collect(Collectors.toList());
    }

    @Override
    public UserAreaAssignmentDto assignUserToArea(UUID areaId, UUID userId) {
        if (!areaRepository.existsById(areaId)) {
            throw new NotFoundException("Area not found with id: " + areaId);
        }
        if (!userRepository.existsById(userId)) {
            throw new NotFoundException("User not found with id: " + userId);
        }

        if (userAreaRepository.findByUserIdAndAreaId(userId, areaId).isPresent()) {
            throw new IllegalArgumentException("User is already assigned to this area");
        }

        UserArea userArea = new UserArea(userId, areaId);
        userAreaRepository.save(userArea);
        return new UserAreaAssignmentDto(userId, areaId);
    }

    @Override
    public void removeUserFromArea(UUID areaId, UUID userId) {
        if (!userAreaRepository.findByUserIdAndAreaId(userId, areaId).isPresent()) {
            throw new NotFoundException("User-area assignment not found");
        }
        userAreaRepository.deleteById(new com.interveloz.entity.UserAreaId(userId, areaId));
    }

    @Override
    public List<AreaDto> findAreasByUserId(UUID userId) {
        return areaRepository.findEnabledAreasByUserId(userId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<AreaDto> findAreasByUserEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new NotFoundException("User not found with email: " + email));
        return findAreasByUserId(user.getId());
    }

    private AreaDto toDto(Area area) {
        return new AreaDto(
                area.getId(),
                area.getName(),
                area.getDescription(),
                area.isEnabled(),
                area.getCreatedAt(),
                area.getUpdatedAt()
        );
    }
}