-- V5: Seed default roles (master data)
-- S1: Insert SUPER_ADMIN with all permissions
-- S2: Insert OPERADOR_USUARIOS with USUARIOS permissions only
-- S3: Insert USUARIO with only CAMBIAR_PASS_PROPIO permission

-- SUPER_ADMIN role
INSERT INTO roles (id, name, description, created_at) VALUES
    (gen_random_uuid(), 'SUPER_ADMIN', 'Acceso total al sistema', now())
ON CONFLICT (name) DO NOTHING;

-- OPERADOR_USUARIOS role
INSERT INTO roles (id, name, description, created_at) VALUES
    (gen_random_uuid(), 'OPERADOR_USUARIOS', 'Operador de usuarios con permisos de gestión completa', now())
ON CONFLICT (name) DO NOTHING;

-- USUARIO role (genérico, solo cambia su propia contraseña)
INSERT INTO roles (id, name, description, created_at) VALUES
    (gen_random_uuid(), 'USUARIO', 'Usuario básico sin permisos de administración', now())
ON CONFLICT (name) DO NOTHING;

-- Assign all permissions to SUPER_ADMIN
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by)
SELECT r.id, p.id, now(), null
FROM roles r, permissions p
WHERE r.name = 'SUPER_ADMIN'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign USUARIOS permissions to OPERADOR_USUARIOS
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by)
SELECT r.id, p.id, now(), null
FROM roles r, permissions p
WHERE r.name = 'OPERADOR_USUARIOS'
  AND p.screen = 'USUARIOS'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign only CAMBIAR_PASS_PROPIO to USUARIO
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by)
SELECT r.id, p.id, now(), null
FROM roles r, permissions p
WHERE r.name = 'USUARIO'
  AND p.code = 'USUARIOS_CAMBIAR_PASS_PROPIO'
ON CONFLICT (role_id, permission_id) DO NOTHING;