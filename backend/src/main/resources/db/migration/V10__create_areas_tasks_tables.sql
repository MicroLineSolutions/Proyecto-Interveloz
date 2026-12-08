-- V10: Create areas, user_areas, and tasks tables + permissions
-- S1: Create areas table and user_areas junction table
-- S2: Create tasks table with generic object reference fields and Flowable linkage
-- S3: Seed permissions for AREAS and TAREAS modules and assign to SUPER_ADMIN

-- 1. Table areas
CREATE TABLE IF NOT EXISTS areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE
);

-- 2. Table user_areas (many-to-many relationship)
CREATE TABLE IF NOT EXISTS user_areas (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    area_id UUID NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, area_id)
);

-- 3. Table tasks
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    due_date TIMESTAMP WITH TIME ZONE,
    has_time BOOLEAN NOT NULL DEFAULT false,
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
    area_id UUID REFERENCES areas(id) ON DELETE SET NULL,
    object_type VARCHAR(100),
    object_id VARCHAR(100),
    object_url VARCHAR(500),
    flowable_task_id VARCHAR(100),
    process_instance_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_creator_id ON tasks(creator_id);
CREATE INDEX IF NOT EXISTS idx_tasks_area_id ON tasks(area_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_object ON tasks(object_type, object_id);

-- 4. Seed default areas
INSERT INTO areas (id, name, description, enabled, created_at) VALUES
    (gen_random_uuid(), 'Administracion', 'Area administrativa general', true, now()),
    (gen_random_uuid(), 'Usuario General', 'Area por defecto para usuarios generales', true, now()),
    (gen_random_uuid(), 'Ventas', 'Area comercial y de ventas', true, now()),
    (gen_random_uuid(), 'Bodega', 'Area de inventario y bodega', true, now())
ON CONFLICT (name) DO NOTHING;

-- 5. Permissions for AREAS module
INSERT INTO permissions (id, code, screen, action, description, is_system) VALUES
    (gen_random_uuid(), 'AREAS_ACCESO', 'AREAS', 'ACCESO', 'Ver menu y acceder a gestion de areas', true),
    (gen_random_uuid(), 'AREAS_LEER', 'AREAS', 'LEER', 'Ver listado y detalle de areas', true),
    (gen_random_uuid(), 'AREAS_GESTIONAR', 'AREAS', 'GESTIONAR', 'Crear, editar, activar/desactivar y asignar usuarios a areas', true)
ON CONFLICT (code) DO NOTHING;

-- 6. Permissions for TAREAS module
INSERT INTO permissions (id, code, screen, action, description, is_system) VALUES
    (gen_random_uuid(), 'TAREAS_ACCESO', 'TAREAS', 'ACCESO', 'Ver menu Tareas y acceder al modulo de tareas', true),
    (gen_random_uuid(), 'TAREAS_VER_TODAS', 'TAREAS', 'VER_TODAS', 'Ver todas las tareas de cualquier usuario o area (Admin)', true),
    (gen_random_uuid(), 'TAREAS_ASIGNAR_TODAS', 'TAREAS', 'ASIGNAR_TODAS', 'Asignar tareas a cualquier usuario o area (Admin)', true),
    (gen_random_uuid(), 'TAREAS_VER_GRUPO', 'TAREAS', 'VER_GRUPO', 'Ver las tareas asignadas a su grupo/area (Lider de grupo)', true),
    (gen_random_uuid(), 'TAREAS_ASIGNAR_GRUPO', 'TAREAS', 'ASIGNAR_GRUPO', 'Asignar tareas a usuarios de su misma area (Lider de grupo)', true),
    (gen_random_uuid(), 'TAREAS_VER_PROPIAS', 'TAREAS', 'VER_PROPIAS', 'Ver solo las tareas asignadas a si mismo o creadas por el', true),
    (gen_random_uuid(), 'TAREAS_ASIGNAR_PROPIAS', 'TAREAS', 'ASIGNAR_PROPIAS', 'Asignar/auto-asignar tareas a si mismo', true),
    (gen_random_uuid(), 'TAREAS_CREAR', 'TAREAS', 'CREAR', 'Crear nuevas tareas', true),
    (gen_random_uuid(), 'TAREAS_EDITAR', 'TAREAS', 'EDITAR', 'Editar estado y datos de tareas', true),
    (gen_random_uuid(), 'TAREAS_ELIMINAR', 'TAREAS', 'ELIMINAR', 'Eliminar tareas', true)
ON CONFLICT (code) DO NOTHING;

-- 7. Assign all new permissions to SUPER_ADMIN
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by)
SELECT r.id, p.id, now(), null
FROM roles r, permissions p
WHERE r.name = 'SUPER_ADMIN'
  AND p.code IN (
      'AREAS_ACCESO', 'AREAS_LEER', 'AREAS_GESTIONAR',
      'TAREAS_ACCESO', 'TAREAS_VER_TODAS', 'TAREAS_ASIGNAR_TODAS',
      'TAREAS_VER_GRUPO', 'TAREAS_ASIGNAR_GRUPO',
      'TAREAS_VER_PROPIAS', 'TAREAS_ASIGNAR_PROPIAS',
      'TAREAS_CREAR', 'TAREAS_EDITAR', 'TAREAS_ELIMINAR'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;
