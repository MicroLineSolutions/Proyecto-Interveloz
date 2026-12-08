package com.interveloz.controller;

import com.interveloz.dto.AreaDto;
import com.interveloz.dto.CreateAreaRequest;
import com.interveloz.dto.UpdateAreaRequest;
import com.interveloz.dto.UserAreaAssignmentDto;
import com.interveloz.service.AreaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/areas")
public class AreaController {

    private final AreaService areaService;

    public AreaController(AreaService areaService) {
        this.areaService = areaService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('AREAS_GESTIONAR')")
    public ResponseEntity<AreaDto> create(@Valid @RequestBody CreateAreaRequest request) {
        AreaDto created = areaService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('AREAS_LEER')")
    public ResponseEntity<List<AreaDto>> findAll() {
        return ResponseEntity.ok(areaService.findAll());
    }

    @GetMapping("/enabled")
    @PreAuthorize("hasAuthority('AREAS_LEER')")
    public ResponseEntity<List<AreaDto>> findAllEnabled() {
        return ResponseEntity.ok(areaService.findAllEnabled());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('AREAS_LEER')")
    public ResponseEntity<AreaDto> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(areaService.findById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('AREAS_GESTIONAR')")
    public ResponseEntity<AreaDto> update(@PathVariable UUID id, @Valid @RequestBody UpdateAreaRequest request) {
        return ResponseEntity.ok(areaService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('AREAS_GESTIONAR')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        areaService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/users")
    @PreAuthorize("hasAuthority('AREAS_LEER')")
    public ResponseEntity<List<UserAreaAssignmentDto>> getUserAssignments(@PathVariable UUID id) {
        return ResponseEntity.ok(areaService.getUserAssignments(id));
    }

    @PostMapping("/{id}/users")
    @PreAuthorize("hasAuthority('AREAS_GESTIONAR')")
    public ResponseEntity<UserAreaAssignmentDto> assignUserToArea(
            @PathVariable UUID id,
            @RequestBody UserAreaAssignmentDto assignment) {
        UserAreaAssignmentDto created = areaService.assignUserToArea(id, assignment.userId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{id}/users/{userId}")
    @PreAuthorize("hasAuthority('AREAS_GESTIONAR')")
    public ResponseEntity<Void> removeUserFromArea(@PathVariable UUID id, @PathVariable UUID userId) {
        areaService.removeUserFromArea(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/my-areas")
    @PreAuthorize("hasAuthority('AREAS_LEER')")
    public ResponseEntity<List<AreaDto>> findMyAreas(Authentication authentication) {
        String email = authentication.getName();
        // We'll need to get userId from email - for now, let's use the service directly
        // This requires AuthService to be injected, let's add it
        return ResponseEntity.ok(areaService.findAreasByUserEmail(email));
    }
}