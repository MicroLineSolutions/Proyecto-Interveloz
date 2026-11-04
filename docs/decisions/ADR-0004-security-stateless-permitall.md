# ADR-0004: Spring Security en permitAll temporal (stateless)

- Estado: Adoptado (2026-10-28) — temporal por diseño

## Contexto

El stack incluye Spring Security, pero el usuario excluyó expresamente "usuarios completos" y "autenticación avanzada" de esta primera etapa. Aún así, la base **debe tener ya** el filtro de seguridad puesto para no improvisarlo después.

## Decisión

- `SecurityFilterChain` con: sesiones STATELESS, CSRF deshabilitado (no aplica a API stateless con permitAll; se re-evaluará al introducir auth) y **permitAll para todos los endpoints**.
- Sin usuarios, sin formLogin, sin httpBasic, sin roles.

## Consecuencias (leer ante de desplegar)

- ⚠️ CUALQUIER equipo con acceso de red puede invocar la API hoy. Es la situación documentada y aceptada para desarrollo local; NO apto para despliegue real.
- Cuando se introduzca autenticación: el contrato de los endpoints no cambia; solo cambia `SecurityConfig` (la permitAll se sustituye por la cadena real).

## Alternativas descartadas

- httpBasic placeholder: parece más "listo" pero introduce usuarios de ejemplo falsos y testing extra; mejor un permitAll explícito y honesto.
