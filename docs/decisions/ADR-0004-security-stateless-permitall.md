# ADR-0004: Spring Security en permitAll temporal (stateless) — ACTUALIZADO

- Estado: Adoptado (2026-10-28) — temporal por diseño; **Actualizado 2026-11-12: JWT + Refresh Tokens implementados (TD-002)**

## Contexto

El stack incluye Spring Security, pero el usuario excluyó expresamente "usuarios completos" y "autenticación avanzada" de esta primera etapa. Aún así, la base **debe tener ya** el filtro de seguridad puesto para no improvisarlo después.

## Decisión (original)

- `SecurityFilterChain` con: sesiones STATELESS, CSRF deshabilitado (no aplica a API stateless con permitAll; se re-evaluará al introducir auth) y **permitAll para todos los endpoints**.
- Sin usuarios, sin formLogin, sin httpBasic, sin roles.

## Actualización 2026-11-12 (TD-002): JWT Access Token + Refresh Token con rotación y revocación

- **Access Token (JWT)**: 15 min expiración, HS256, claims: `sub` (email), `fullName`, `permissions[]`, `jti`, `iat`, `exp`. Header `Authorization: Bearer`.
- **Refresh Token (opaque)**: 7 días expiración, string aleatorio 72 chars, almacenado en BD (`refresh_tokens`) con BCrypt hash + SHA-256 lookup. Cookie `HttpOnly; SameSite=Strict; Path=/api/auth`.
- **Rotación**: Cada `/api/auth/refresh` revoca token anterior y emite nuevo (rotación). `replaced_by_token_id` encadena tokens.
- **Detección de reutilización**: Uso de token ya rotado → revoca **todos** los tokens del usuario (posible robo de sesión).
- **Revocación admin**: `TokenService.revokeAllForUser(userId)` invalida todas las sesiones.
- **Endpoints**: `/api/auth/login` (body+cookie), `/api/auth/refresh` (cookie→body+cookie), `/api/auth/logout` (cookie→204+cookie clear), `/api/auth/me` (Bearer→user info).
- **Frontend interceptor**: `apiClient.ts` maneja 401 → refresh automático → reintento; `credentials: 'include'` para cookies; cola de peticiones durante refresh.
- **SecurityConfig**: Migrado de `permitAll` a JWT filter + `@EnableMethodSecurity` + `@PreAuthorize` en endpoints.

## Consecuencias (leer antes de desplegar)

- ⚠️ **AHORA CON AUTENTICACIÓN REAL**: Los endpoints protegidos requieren access token válido.
- Refresh token en cookie HttpOnly → XSS-safe, pero requiere HTTPS en producción (`Secure=true`).
- Rotación de refresh tokens invalida tokens antiguos → cliente debe manejar 401 en refresh (re-login).
- Detección de reutilización revoca toda la sesión del usuario → falso positivo posible si cliente reenvía petición (mitigado por cola en frontend).

## Alternativas descartadas

- httpBasic placeholder: parece más "listo" pero introduce usuarios de ejemplo falsos y testing extra; mejor un permitAll explícito y honesto.
- Refresh token en localStorage: vulnerable a XSS; cookie HttpOnly preferida.
- JWT refresh token (stateless): no permite revocación/rotación en servidor; opaque token en BD elegido.
- Access token largo (24h) sin refresh: riesgo de token robado; access corto + refresh largo elegido.
