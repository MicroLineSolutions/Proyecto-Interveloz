package com.interveloz.controller;

import com.interveloz.dto.PermissionDto;
import com.interveloz.service.PermissionService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/permissions")
public class PermissionController {

    private final PermissionService permissionService;

    public PermissionController(PermissionService permissionService) {
        this.permissionService = permissionService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLES_LEER')")
    public ResponseEntity<List<PermissionDto>> findAll(HttpServletRequest httpRequest) {
        return ResponseEntity.ok(permissionService.findAll());
    }

    @GetMapping("/by-screen")
    @PreAuthorize("hasAuthority('ROLES_LEER')")
    public ResponseEntity<Map<String, List<PermissionDto>>> findByScreen(HttpServletRequest httpRequest) {
        return ResponseEntity.ok(permissionService.findByScreen());
    }
}