# Feature: Gestor de Tareas para Aplicacion Base

Objetivo: Implementar un gestor de tareas completo con permisos por rol/area, fechas flexibles, vista kanban/tabla, notificaciones en header, soporte generico de vinculacion a objetos con idTarea, y mapa de calor en calendario.
Rama: main
Estrategia de entrega: ask-on-risk
Test runner: docker compose --profile test run --build --rm backend-test & docker run --rm --network none interveloz-frontend npm run build

## Specs

- S1: Modulo de Areas y Agrupacion de Usuarios. Permitir la creacion y gestion de Areas (ej. Administracion, Usuario general, Ventas, Bodega) y la relacion muchos a muchos con los usuarios (un usuario puede pertenecer a multiples areas).
- S2: Permisos Granulares de Tareas y Areas. Definir permisos para administracion de areas (`AREAS_GESTIONAR`) y visibilidad/asignacion de tareas por nivel: `TAREAS_VER_TODAS`, `TAREAS_ASIGNAR_TODAS` (Administrador); `TAREAS_VER_GRUPO`, `TAREAS_ASIGNAR_GRUPO` (Lider de grupo / area); `TAREAS_VER_PROPIAS`, `TAREAS_ASIGNAR_PROPIAS` (Usuario individual). Un lider solo debe ver y asignar tareas a usuarios de sus mismas areas.
- S3: Entidad de Tareas con Campos Genericos. Registrar tareas con titulo, descripcion, responsable (usuario asignado), creador, estado (Pendiente, En proceso, Terminada), prioridad, fecha de ejecucion (opcional: solo fecha o fecha y hora), area asignada, y campos genericos para vinculacion con objetos de la aplicacion (`objectType`, `objectId`, `objectUrl`).
- S4: Vista de Tareas (Tabla y Kanban / Columnas por Estado). Vista principal de tareas con filtros (completadas vs sin cumplir, filtro por area/usuario) y vista estilo Kanban por columnas de estado (Pendiente, En proceso, Terminada) reutilizable.
- S5: Notificaciones y Lista de Tareas en Barra Superior (Campana). El icono de campana desplegara la lista de tareas asignadas al usuario actual, ordenadas por defecto de mas antigua a mas reciente, con opcion de invertir el orden, con badge de conteo y boton de enlace si la tarea posee `objectUrl`.
- S6: Vinculacion con Objetos e idTarea. Permitir que cualquier registro u objeto de la aplicacion se asocie a una tarea mediante `idTarea`, permitiendo consultar e indicar el avance/estado de la tarea desde el propio modulo del objeto.
- S7: Calendario con Mapa de Calor en Barra Superior. Al hacer clic en la fecha actual / icono de calendario de la barra superior, mostrar un calendario interactivo con mapa de calor de intensidad/densidad de tareas asignadas por dia.

## Tasks

- [x] T1 (S1, S2): Migracion Flyway y backend para entidad Area, asignaciones Usuario-Area, entidades de Tarea y permisos granulares. Route: direct inline. Commit: [to be recorded]
- [x] T2 (S3, S6): Backend Services, Repositories y REST Controllers para Areas, Tareas y vinculacion generica de objetos (`idTarea`). Route: direct inline. Commit: [to be recorded]
- [x] T3 (S1, S2): Frontend API services, types, hooks y pagina de Gestion de Areas y Asignaciones de Usuarios a Areas. Route: direct inline. Commit: [to be recorded]
- [x] T4 (S4): Frontend Pagina principal de Tareas con vista de Tabla y Tablero Kanban por columnas de estado reutilizable, filtrado por permisos. Route: direct inline. Commit: [to be recorded]
- [x] T5 (S5): Actualizacion del componente TaskDropdown (icono de campana) con ordenacion ascendente/descendente, badge, resumen con tareas que vencen hoy, enlace a objeto. Route: direct inline.
- [x] T6 (S7): Componente de Calendario con Mapa de Calor en el header (CalendarHeatmap.tsx) integrado al widget de fecha. Route: direct inline.
- [x] T7 (S6): Componente/Modal reutilizable de avance de tarea por `idTarea` (TaskProgressWidget.tsx) para integracion en modulos de objetos de la aplicacion. Route: direct inline.

## Log

- L1: Solicitud inicial del usuario:
"Gestor de tareas para aplicación base

Se requiere que se pueda registrar tareas y asignar un responsable (Esto va por permisos un lider de equipo puede asignar responsable, otro el mismo usuario puede asignarse tareas y otro solo ver las tareas asignadas a él), algunas tareas van sin fecha de venciemiento y otras con fecha de ejecución como reuniones o citas, sería bueno poder fecha y en otros casos fecha y hora.
Se requiere de una vista que muestre la lista de tareas, según permisos puede ver las asignadas solo a él o a su grupo, incluso si es administrador ver las tareas de todos, poder filtrar las completadas y las sin cumplir
Se requiere que se puedan agrupar los usuarios por áreas, Por ejemplo administración, usuario general, más adelante ventas, administrativa, bodega.
Se requiere que según los permisos el usuario que tiene permisos de asignar tareas a su grupo pueda ver solo los usuarios de su grupo, y las tareas de su grupo.
En la barra superior de la aplicación hay una lista de tareas identificada con un icono de una campana, el contenido de esa lista son las tareas asignadas a ese usuario, por defecto se ordenan del más antiguo al más reciente, si el usuario lo desea puede cambiar el orden.
Las tareas que son de acciones específicas sobre un objeto de la aplicación que tienen la opción de tener un link se debe poder agregar un botón en la tarea para que le lleve al usuario al objeto de esa tarea.
Las tareas deben tener estados Pendiente, en proceso y terminada.
Si un objeto está asociado con una tarea en la tabla principal de ese registro de objeto debe haber un campo de idTarea ya que el usuario debe poder indicar desde ese módulo del objeto el avance de la tarea.
En la barra superior de la aplicación existe un campo con la fecha actual y un ícono de calendario, debemos agregar a ese icono la funcionalidad para mostrar un calendario y en ese calendario poder modtrar un mapa de calor de acuerdo a las tareas asignadas por día."

Aclaraciones y decisiones del usuario:
1. Relacion entre Tareas y Objetos: Estructura generica (tipoObjeto + idObjeto + urlLink) para compatibilidad con futuros objetos.
2. Motor/Vista: Vista Kanban por columnas configurable y modelo reutilizable.
3. Asignacion a Areas: Usuario pertenece a multiples areas.
4. Estados Kanban: Fijos por ahora (`PENDING`, `IN_PROGRESS`, `COMPLETED`). Configurabilidad queda como deuda tecnica TD-006 registrada en `docs/technical-debt.md`.
5. Prioridad: Sin codigo quemado. Configuracion externa (enum/config/DB), no literales en codigo.
6. Notificaciones: Polling (como TaskDropdown actual, 30s) + alerta toast en esquina superior derecha con duracion definida informando nueva tarea asignada. Interes en evaluar WebSocket/SSE en futuro.
7. Calendario / Heatmap: Solo tareas con fecha asignada (`due_date`). Tareas sin fecha no aparecen en el calendario.
8. Componente `idTarea`: Ambos - widget embebido en detalle del objeto (lista de tareas) + boton en lista que abre modal con tareas asociadas.
9. Permiso `TAREAS_ACCESO`: Permiso configurable dentro del esquema de roles. Inicialmente: todos los usuarios autenticados pueden ver y gestionar sus propias tareas.
10. Campana (header): Orden por defecto mas antigua primero (ASC por `created_at`), con toggle a descendente. Mostrar resumen: cantidad de pendientes y cuantas vencen hoy. Resaltar visualmente las que vencen hoy.
11. T4 completado: TaskKanban.tsx (componente reutilizable), TasksPage.tsx (Tabla + Kanban con filtros, paginacion, ordenacion, CRUD basico), ruta /tareas agregada, item de navegacion en DashboardLayout.
12. T5 completado: TaskDropdown.tsx actualizado con toggle orden ASC/DESC (icono flecha), badge de conteo, resumen "vencen hoy" (cuenta + resaltado visual), enlace "Abrir objeto" para tareas con object_url.
13. T6 completado: CalendarHeatmap.tsx componente reutilizable con mapa de calor por intensidad (4 niveles), leyenda, tooltips, modo compacto para header. Integrado en DashboardLayout junto al widget de fecha.
14. T7 completado: TaskProgressWidget.tsx componente reutilizable con dos modos: `embedded` (widget en detalle de objeto con barra de progreso, lista expandible, link a /tareas filtrado) y `modal` (modal centrado con misma info). Hook `useTaskProgressModal` para abrir modal desde cualquier modulo. Filtra por object_type + object_id (idTarea).
