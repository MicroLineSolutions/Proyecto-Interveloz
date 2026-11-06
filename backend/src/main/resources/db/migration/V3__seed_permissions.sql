-- V3: Seed permissions catalog (master data, immutable from UI)
-- S1: Insert all permissions for USUARIOS, ROLES, DASHBOARD modules only

-- USUARIOS module
INSERT INTO permissions (id, code, screen, action, description, is_system) VALUES
    (gen_random_uuid(), 'USUARIOS_ACCESO', 'USUARIOS', 'ACCESO', 'Ver menú Usuarios y acceder a la pantalla /usuarios', true),
    (gen_random_uuid(), 'USUARIOS_LEER', 'USUARIOS', 'LEER', 'Ver listado y detalle de usuarios', true),
    (gen_random_uuid(), 'USUARIOS_CREAR', 'USUARIOS', 'CREAR', 'Crear nuevos usuarios', true),
    (gen_random_uuid(), 'USUARIOS_EDITAR', 'USUARIOS', 'EDITAR', 'Editar datos de usuarios (nombre, email, etc.)', true),
    (gen_random_uuid(), 'USUARIOS_BLOQUEAR', 'USUARIOS', 'BLOQUEAR', 'Bloquear/deshabilitar usuarios', true),
    (gen_random_uuid(), 'USUARIOS_DESBLOQUEAR', 'USUARIOS', 'DESBLOQUEAR', 'Desbloquear/habilitar usuarios', true),
    (gen_random_uuid(), 'USUARIOS_CAMBIAR_PASS', 'USUARIOS', 'CAMBIAR_PASS', 'Cambiar contraseña de usuarios (admin)', true),
    (gen_random_uuid(), 'USUARIOS_CAMBIAR_PASS_PROPIO', 'USUARIOS', 'CAMBIAR_PASS_PROPIO', 'Cambiar su propia contraseña', true),
    (gen_random_uuid(), 'USUARIOS_ELIMINAR', 'USUARIOS', 'ELIMINAR', 'Eliminar usuarios', true)

ON CONFLICT (code) DO NOTHING;

-- ROLES module
INSERT INTO permissions (id, code, screen, action, description, is_system) VALUES
    (gen_random_uuid(), 'ROLES_ACCESO', 'ROLES', 'ACCESO', 'Ver menú Roles y acceder a la pantalla /roles', true),
    (gen_random_uuid(), 'ROLES_LEER', 'ROLES', 'LEER', 'Ver listado y detalle de roles', true),
    (gen_random_uuid(), 'ROLES_CREAR', 'ROLES', 'CREAR', 'Crear nuevos roles', true),
    (gen_random_uuid(), 'ROLES_EDITAR', 'ROLES', 'EDITAR', 'Editar nombre y descripción de roles', true),
    (gen_random_uuid(), 'ROLES_ASIGNAR_PERMISOS', 'ROLES', 'ASIGNAR_PERMISOS', 'Gestionar permisos asignados a roles', true),
    (gen_random_uuid(), 'ROLES_ELIMINAR', 'ROLES', 'ELIMINAR', 'Eliminar roles', true)

ON CONFLICT (code) DO NOTHING;

-- DASHBOARD module (home)
INSERT INTO permissions (id, code, screen, action, description, is_system) VALUES
    (gen_random_uuid(), 'DASHBOARD_ACCESO', 'DASHBOARD', 'ACCESO', 'Acceder al dashboard / (home)', true)

ON CONFLICT (code) DO NOTHING;