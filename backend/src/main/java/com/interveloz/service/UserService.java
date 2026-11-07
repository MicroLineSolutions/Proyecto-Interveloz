package com.interveloz.service;

import com.interveloz.dto.BulkActionRequest;
import com.interveloz.dto.BulkActionResult;
import com.interveloz.dto.CreateUserRequest;
import com.interveloz.dto.UpdateUserRequest;
import com.interveloz.dto.UserDto;
import com.interveloz.dto.UserListRequest;
import com.interveloz.dto.UserListResponse;
import com.interveloz.entity.Role;
import com.interveloz.entity.User;
import com.interveloz.repository.RolePermissionRepository;
import com.interveloz.repository.RoleRepository;
import com.interveloz.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, RoleRepository roleRepository, RolePermissionRepository rolePermissionRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserListResponse findAll(UserListRequest request) {
        Pageable pageable = buildPageable(request);
        Page<User> page = userRepository.findAllWithFilters(
                request.filterEmail(),
                request.filterName(),
                request.filterEnabled(),
                request.filterRoleId(),
                pageable
        );

        List<UserDto> users = page.getContent().stream()
                .map(this::toDto)
                .collect(Collectors.toList());

        return new UserListResponse(
                users,
                page.getTotalElements(),
                page.getNumber(),
                page.getSize(),
                page.getTotalPages()
        );
    }

    @Transactional
    public UserDto create(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException("Email ya registrado: " + request.email());
        }

        User user = new User(
                request.email(),
                passwordEncoder.encode(request.password()),
                request.fullName()
        );
        if (request.roleId() != null) {
            user.setRoleId(request.roleId());
        }
        User saved = userRepository.save(user);
        return toDto(saved);
    }

    public UserDto findById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + id));
        return toDto(user);
    }

    @Transactional
    public UserDto update(UUID id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + id));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName());
        }
        if (request.enabled() != null) {
            user.setEnabled(request.enabled());
        }

        User saved = userRepository.save(user);
        return toDto(saved);
    }

    @Transactional
    public void changePassword(UUID id, com.interveloz.dto.ChangePasswordRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + id));

        // Si se proporciona currentPassword (cambio autogestionado), validar que coincida
        if (request.currentPassword() != null && !request.currentPassword().isBlank()) {
            if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
                throw new IllegalArgumentException("Contraseña actual incorrecta");
            }
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("La nueva contraseña debe ser diferente a la actual");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public BulkActionResult bulkAction(BulkActionRequest request) {
        Map<UUID, String> failed = new LinkedHashMap<>();
        List<UUID> successful = request.userIds().stream()
                .filter(id -> {
                    try {
                        User user = userRepository.findById(id)
                                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + id));

                        switch (request.action()) {
                            case LOCK -> user.setEnabled(false);
                            case UNLOCK -> user.setEnabled(true);
                        }
                        userRepository.save(user);
                        return true;
                    } catch (Exception e) {
                        failed.put(id, e.getMessage());
                        return false;
                    }
                })
                .collect(Collectors.toList());

        return new BulkActionResult(successful, failed);
    }

    private Pageable buildPageable(UserListRequest request) {
        Sort.Direction direction = "asc".equalsIgnoreCase(request.sortDirOrDefault()) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort sort = Sort.by(direction, request.sortByOrDefault());
        return PageRequest.of(request.pageOrDefault(), request.sizeOrDefault(), sort);
    }

    @Transactional
    public UserDto assignRole(UUID userId, UUID roleId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + userId));
        if (roleId != null) {
            // Validar que el rol exista (aunque la FK lo hará, damos mensaje claro)
            // Podríamos inyectar RoleRepository, pero la FK constraint es suficiente
            user.setRoleId(roleId);
        } else {
            user.setRoleId(null);
        }
        User saved = userRepository.save(user);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public UUID getUserRole(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + userId));
        return user.getRoleId();
    }

    @Transactional(readOnly = true)
    public List<String> getUserPermissions(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + userId));

        UUID roleId = user.getRoleId();
        if (roleId == null) {
            return List.of();
        }

        return rolePermissionRepository.findByRoleId(roleId).stream()
                .map(rp -> rp.getPermission().getCode())
                .collect(Collectors.toList());
    }

    private UserDto toDto(User user) {
        return new UserDto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.isEnabled(),
                user.getRoleId(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    @Transactional(readOnly = true)
    public Role findRoleById(UUID roleId) {
        return roleRepository.findById(roleId).orElse(null);
    }
}