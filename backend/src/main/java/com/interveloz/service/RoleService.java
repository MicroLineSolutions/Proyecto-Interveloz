package com.interveloz.service;

import com.interveloz.dto.AssignPermissionsRequest;
import com.interveloz.dto.CreateRoleRequest;
import com.interveloz.dto.PermissionDto;
import com.interveloz.dto.RoleDto;
import com.interveloz.dto.UpdateRoleRequest;
import com.interveloz.entity.Permission;
import com.interveloz.entity.Role;
import com.interveloz.entity.RolePermission;
import com.interveloz.entity.RolePermissionId;
import com.interveloz.repository.PermissionRepository;
import com.interveloz.repository.RolePermissionRepository;
import com.interveloz.repository.RoleRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class RoleService {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final RolePermissionRepository rolePermissionRepository;

    public RoleService(RoleRepository roleRepository, PermissionRepository permissionRepository, RolePermissionRepository rolePermissionRepository) {
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.rolePermissionRepository = rolePermissionRepository;
    }

    @Transactional(readOnly = true)
    public List<RoleDto> findAll() {
        return roleRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public RoleDto findById(UUID id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Rol no encontrado: " + id));
        return toDto(role);
    }

    public RoleDto create(CreateRoleRequest request) {
        if (roleRepository.existsByName(request.name())) {
            throw new IllegalArgumentException("Ya existe un rol con el nombre: " + request.name());
        }
        Role role = new Role(request.name(), request.description());
        Role saved = roleRepository.save(role);
        return toDto(saved);
    }

    public RoleDto update(UUID id, UpdateRoleRequest request) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Rol no encontrado: " + id));
        if (!role.getName().equals(request.name()) && roleRepository.existsByName(request.name())) {
            throw new IllegalArgumentException("Ya existe un rol con el nombre: " + request.name());
        }
        role.setName(request.name());
        role.setDescription(request.description());
        Role saved = roleRepository.save(role);
        return toDto(saved);
    }

    public void delete(UUID id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Rol no encontrado: " + id));
        long userCount = roleRepository.countUsersByRoleId(id);
        if (userCount > 0) {
            throw new IllegalStateException("No se puede eliminar el rol: tiene " + userCount + " usuario(s) asignado(s)");
        }
        roleRepository.delete(role);
    }

    @Transactional(readOnly = true)
    public Set<PermissionDto> getPermissions(UUID roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new EntityNotFoundException("Rol no encontrado: " + roleId));
        return role.getPermissions().stream()
                .map(rp -> toDto(rp.getPermission()))
                .collect(Collectors.toSet());
    }

    public void assignPermissions(UUID roleId, AssignPermissionsRequest request) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new EntityNotFoundException("Rol no encontrado: " + roleId));

        // Validar que todos los permisos existan
        List<Permission> permissions = permissionRepository.findAllById(request.permissionIds());
        if (permissions.size() != request.permissionIds().size()) {
            throw new IllegalArgumentException("Uno o más permisos no existen");
        }

        // Limpiar permisos actuales y asignar nuevos
        role.clearPermissions();
        for (Permission p : permissions) {
            RolePermission rp = new RolePermission(roleId, p.getId(), null); // grantedBy se podría obtener del contexto de seguridad
            role.addPermission(rp);
        }
        roleRepository.save(role);
    }

    private RoleDto toDto(Role role) {
        Set<PermissionDto> permissionDtos = role.getPermissions().stream()
                .map(rp -> toDto(rp.getPermission()))
                .collect(Collectors.toSet());
        return new RoleDto(
                role.getId(),
                role.getName(),
                role.getDescription(),
                role.getCreatedAt(),
                role.getUpdatedAt(),
                permissionDtos
        );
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