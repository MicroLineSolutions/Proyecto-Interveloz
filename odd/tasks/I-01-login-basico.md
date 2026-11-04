# Feature: I-01 — Login funcional básico

Objective: entregar un login funcional con vista de login, pantalla de bienvenida protegida, usuario y contraseña en base de datos con hash BCrypt, estándar de seguridad inicial (JWT stateless). Corte vertical completo: DB → Backend → API → Frontend.

Branch: `main` (work-unit commits, no push hasta que el usuario autorice).
Delivery strategy: un commit de unidad de trabajo al cerrar el incremento.
Test runner: backend JUnit 5 via Maven en Docker (`backend-test` contra PostgreSQL real); frontend `tsc -b && vite build` en contenedor.

## Specs

S1 — **Flyway crea tabla `users`** con columnas: `id` (UUID), `email` (unique, not null), `password_hash` (not null), `full_name`, `enabled` (boolean, default true), `created_at` (timestamp), `updated_at` (timestamp).
- Dado: `docker compose up -d db` levantado y healthy
- Cuando: `docker compose --profile test run --rm backend-test` ejecuta Flyway migración V1
- Entonces: logs muestran `Successfully validated 1 migration` y `Schema "public" is up to date`
- Verificación: `grep "Successfully validated 1 migration" /tmp/test-output.txt`

S2 — **Usuario de prueba seed idempotente** existe en BD: `email: admin@interveloz.local`, `password: "Admin123!"` hasheado con BCrypt (strength 10).
- Dado: base con migración V1 aplicada
- Cuando: se ejecuta el seed (en la misma migración V1 o V1.1)
- Entonces: `SELECT email, password_hash FROM users;` devuelve 1 fila, `password_hash` empieza con `$2a$10$`
- Verificación: `docker exec interveloz-db psql -U interveloz -d interveloz_test -c "SELECT email, password_hash FROM users;"`

S3 — **POST `/api/auth/login`** con `{"email":"admin@interveloz.local","password":"Admin123!"}` → **200 + JWT** (`{"token":"eyJ..."}`).
- Dado: usuario `admin@interveloz.local` existe en BD con hash correcto
- Cuando: `curl -X POST http://localhost:8081/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@interveloz.local","password":"Admin123!"}'`
- Entonces: HTTP 200, body JSON con campo `token` string no vacío, 3 partes separadas por `.` (header.payload.signature)
- Verificación: `curl -s -X POST http://localhost:8081/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@interveloz.local","password":"Admin123!"}' | jq -r .token | awk -F. '{print NF}'` → `3`

S4 — **Credenciales inválidas** → **401** con forma de error estándar `{"timestamp","status":401,"error":"Unauthorized","message":"Credenciales inválidas","path":"/api/auth/login"}`.
- Dado: usuario existe en BD
- Cuando: `curl -X POST ... -d '{"email":"admin@interveloz.local","password":"wrong"}'`
- Entonces: HTTP 401, body JSON con campos exactos arriba, `message` = "Credenciales inválidas"
- Verificación: `curl -s -X POST http://localhost:8081/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@interveloz.local","password":"wrong"}' | jq -r .status` → `401`

S5 — **GET `/api/me`** con header `Authorization: Bearer <JWT>` → **200** `{"email":"admin@interveloz.local","fullName":"Administrador"}`.
- Dado: JWT válido obtenido en S3
- Cuando: `curl -H "Authorization: Bearer $TOKEN" http://localhost:8081/api/me`
- Entonces: HTTP 200, body JSON con `email` y `fullName` del usuario
- Verificación: `curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8081/api/me | jq -r .email` → `admin@interveloz.local`

S6 — **GET `/api/me` sin token o token inválido** → **401** forma estándar.
- Dado: endpoint protegido
- Cuando: `curl http://localhost:8081/api/me` (sin header) o con `Bearer invalido`
- Entonces: HTTP 401, body JSON forma estándar error
- Verificación: `curl -s http://localhost:8081/api/me | jq -r .status` → `401`

S7 — **Frontend: página `/login`** muestra formulario email+password; al enviar credenciales válidas guarda token y redirige a `/`.
- Dado: frontend servido en `http://localhost:5174`
- Cuando: navegar a `/login`, completar formulario con `admin@interveloz.local` / `Admin123!`, submit
- Entonces: token guardado (localStorage o memoria), navegación programática a `/`, URL final `http://localhost:5174/`
- Verificación: manual en navegador — formulario visible, submit correcto → URL cambia a `/`

S8 — **Frontend: página `/` (bienvenida)** muestra "Bienvenido, Administrador" y botón "Cerrar sesión"; sin token redirige a `/login`.
- Dado: token válido en storage tras S7
- Cuando: acceder a `/`
- Entonces: texto "Bienvenido, Administrador" visible, botón "Cerrar sesión" funcional; click logout → limpia storage y navega a `/login`
- Verificación: manual en navegador — texto visible, logout funciona, acceso a `/` sin login → redirect a `/login`

## Tasks

T1 — Flyway migration `V1__create_users_table.sql` + seed usuario admin (BCrypt hash de "Admin123!").
T2 — Entidad `User` + `UserRepository` (Spring Data JPA).
T3 — `AuthService` (implementa `UserDetailsService`), `JwtUtil` (generate/validate), `PasswordEncoder` bean (BCrypt strength 10).
T4 — `AuthController`: `POST /api/auth/login`, `GET /api/me`.
T5 — `SecurityConfig`: JWT filter, stateless, `/api/auth/**` permitAll, `/api/**` authenticated, exception handling 401 forma estándar.
T6 — Frontend: `services/auth.ts` (login, me, logout, token storage), `pages/LoginPage.tsx`, `pages/WelcomePage.tsx`.
T7 — Frontend: router simple (`react-router-dom` v7 ya en deps), `PrivateRoute` guard, wiring en `App.tsx`.
T8 — Verificación E2E: `docker compose up -d` → curl S3–S6 → navegador S7–S8.

## Log

L1 — 2026-11-04, user request (verbatim): "Login funcional con vista de login, una pantalla de inicio de bienvenida cuando el usuario se loguea, el usuario y la contraseña debe estar en la base de datos, se trata de un login básico con cierto nivel de seguridad inicial, la contraseña debe estar cifrada, quiero que nos adaptemos a un standar de seguridad pero a nivel inicial, que se pueda probar de manera facil."
L2 — 2026-11-04, spec review gate §2.4: veredicto `APTA` (8/8 checklist OK). Sin decisiones de producto abiertas.