package com.interveloz.controller;

import com.interveloz.dto.ApiError;
import com.interveloz.dto.AssignUserRoleRequest;
import com.interveloz.dto.BulkActionRequest;
import com.interveloz.dto.BulkActionResult;
import com.interveloz.dto.ChangePasswordRequest;
import com.interveloz.dto.CreateUserRequest;
import com.interveloz.dto.UpdateUserRequest;
import com.interveloz.dto.UserDto;
import com.interveloz.dto.UserListRequest;
import com.interveloz.dto.UserListResponse;
import com.interveloz.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('USUARIOS_LEER')")
    public ResponseEntity<UserListResponse> findAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(required = false) String filterEmail,
            @RequestParam(required = false) String filterName,
            @RequestParam(required = false) Boolean filterEnabled,
            @RequestParam(required = false) UUID filterRoleId,
            HttpServletRequest httpRequest
    ) {
        UserListRequest request = new UserListRequest(page, size, sortBy, sortDir, filterEmail, filterName, filterEnabled, filterRoleId);
        UserListResponse response = userService.findAll(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('USUARIOS_CREAR')")
    public ResponseEntity<UserDto> create(@Valid @RequestBody CreateUserRequest request, HttpServletRequest httpRequest) {
        UserDto created = userService.create(request);
        URI location = URI.create("/api/users/" + created.id());
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('USUARIOS_LEER')")
    public ResponseEntity<UserDto> findById(@PathVariable UUID id, HttpServletRequest httpRequest) {
        UserDto user = userService.findById(id);
        return ResponseEntity.ok(user);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAuthority('USUARIOS_EDITAR')")
    public ResponseEntity<UserDto> update(@PathVariable UUID id, @Valid @RequestBody UpdateUserRequest request, HttpServletRequest httpRequest) {
        UserDto updated = userService.update(id, request);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id}/change-password")
    @PreAuthorize("hasAuthority('USUARIOS_CAMBIAR_PASS')")
    public ResponseEntity<?> changePassword(@PathVariable UUID id, @RequestBody ChangePasswordRequest request, HttpServletRequest httpRequest) {
        try {
            userService.changePassword(id, request);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(400).body(new ApiError(
                    java.time.Instant.now().toString(),
                    400,
                    "Bad Request",
                    e.getMessage(),
                    httpRequest.getRequestURI()
            ));
        }
    }

    @PostMapping("/bulk-action")
    @PreAuthorize("hasAuthority('USUARIOS_EDITAR')")
    public ResponseEntity<BulkActionResult> bulkAction(@Valid @RequestBody BulkActionRequest request, HttpServletRequest httpRequest) {
        BulkActionResult result = userService.bulkAction(request);
        return ResponseEntity.ok(result);
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasAuthority('USUARIOS_EDITAR')")
    public ResponseEntity<UserDto> assignRole(@PathVariable UUID id, @Valid @RequestBody AssignUserRoleRequest request, HttpServletRequest httpRequest) {
        UserDto updated = userService.assignRole(id, request.roleId());
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{id}/role")
    @PreAuthorize("hasAuthority('USUARIOS_LEER')")
    public ResponseEntity<UUID> getUserRole(@PathVariable UUID id, HttpServletRequest httpRequest) {
        UUID roleId = userService.getUserRole(id);
        return ResponseEntity.ok(roleId);
    }
}