package com.interveloz.service;

import com.interveloz.dto.PermissionDto;
import com.interveloz.entity.Permission;
import com.interveloz.repository.PermissionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PermissionService {

    private final PermissionRepository permissionRepository;

    public PermissionService(PermissionRepository permissionRepository) {
        this.permissionRepository = permissionRepository;
    }

    public List<PermissionDto> findAll() {
        return permissionRepository.findAllOrderedByScreenAndAction().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public Map<String, List<PermissionDto>> findByScreen() {
        return permissionRepository.findAllOrderedByScreenAndAction().stream()
                .map(this::toDto)
                .collect(Collectors.groupingBy(PermissionDto::screen));
    }

    public PermissionDto findByCode(String code) {
        return permissionRepository.findByCode(code)
                .map(this::toDto)
                .orElseThrow(() -> new IllegalArgumentException("Permiso no encontrado: " + code));
    }

    private PermissionDto toDto(Permission p) {
        return new PermissionDto(
                p.getId(),
                p.getCode(),
                p.getScreen(),
                p.getAction(),
                p.getDescription(),
                p.isSystem()
        );
    }
}