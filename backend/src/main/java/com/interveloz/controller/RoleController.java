package com.interveloz.controller;

import com.interveloz.dto.AssignPermissionsRequest;
import com.interveloz.dto.CreateRoleRequest;
import com.interveloz.dto.PermissionDto;
import com.interveloz.dto.RoleDto;
import com.interveloz.dto.UpdateRoleRequest;
import com.interveloz.service.RoleService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/roles")
public class RoleController {

    private final RoleService roleService;

    public RoleController(RoleService roleService) {
        this.roleService = roleService;
    }

    @GetMapping
    public ResponseEntity<List<RoleDto>> findAll(HttpServletRequest httpRequest) {
        return ResponseEntity.ok(roleService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoleDto> findById(@PathVariable UUID id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(roleService.findById(id));
    }

    @PostMapping
    public ResponseEntity<RoleDto> create(@Valid @RequestBody CreateRoleRequest request, HttpServletRequest httpRequest) {
        RoleDto created = roleService.create(request);
        URI location = URI.create("/api/roles/" + created.id());
        return ResponseEntity.created(location).body(created);
    }

    @PatchMapping("/{id}")
    public ResponseEntity<RoleDto> update(@PathVariable UUID id, @Valid @RequestBody UpdateRoleRequest request, HttpServletRequest httpRequest) {
        RoleDto updated = roleService.update(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id, HttpServletRequest httpRequest) {
        roleService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/permissions")
    public ResponseEntity<Set<PermissionDto>> getPermissions(@PathVariable UUID id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(roleService.getPermissions(id));
    }

    @PostMapping("/{id}/permissions")
    public ResponseEntity<Void> assignPermissions(@PathVariable UUID id, @Valid @RequestBody AssignPermissionsRequest request, HttpServletRequest httpRequest) {
        roleService.assignPermissions(id, request);
        return ResponseEntity.noContent().build();
    }
}