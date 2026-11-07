-- V7: Add SISTEMA_ESTADO_ACCESO permission for System Status page
-- S1: Insert SISTEMA permission for system health access
-- S2: Assign SISTEMA_ESTADO_ACCESO to SUPER_ADMIN role

-- SISTEMA module
INSERT INTO permissions (id, code, screen, action, description, is_system) VALUES
    (gen_random_uuid(), 'SISTEMA_ESTADO_ACCESO', 'SISTEMA', 'ESTADO_ACCESO', 'Ver menú Estado del Sistema y acceder a la pantalla /system-status', true)

ON CONFLICT (code) DO NOTHING;

-- Assign SISTEMA_ESTADO_ACCESO to SUPER_ADMIN
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by)
SELECT r.id, p.id, now(), null
FROM roles r, permissions p
WHERE r.name = 'SUPER_ADMIN'
  AND p.code = 'SISTEMA_ESTADO_ACCESO'
ON CONFLICT (role_id, permission_id) DO NOTHING;