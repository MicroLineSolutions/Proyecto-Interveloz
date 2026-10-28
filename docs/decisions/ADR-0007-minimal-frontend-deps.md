# ADR-0007: Frontend minimalista — sin router ni librerías de UI/estado en esta etapa

- Estado: Adoptado (2026-10-28)

## Contexto

El usuario pidió una estructura frontend "preparada para una aplicación empresarial" evitando "una cantidad excesiva de librerías sin justificar su necesidad". Esta etapa solo tiene una página técnica de validación.

## Decisión

- Dependencias solo justificables: `react`, `react-dom`, `typescript`, `vite`, `@vitejs/plugin-react`, `@types/react(-dom)`.
- No se añade: react-router (no hay rutas reales aún), state manager (el hook local `useAsync` cubre el caso), UI kits, axios (fetch nativo tipado alcanza).
- La estructura preparada para crecer existe: `components/`, `pages/`, `layouts/`, `services/`, `hooks/`, `types/`.
- La carpeta `routes/` propuesta por el usuario no se crea todavía: AL integrar la primera navegación real se añade react-router y esa carpeta en el mismo commit (decisión documentada en lugar de estructura vacía).

## Consecuencias

- Cero dependencias de mantenimiento por decidir "por si acaso" mientras la arquitectura se estabiliza.
- La primera feature de negocio probablemente añada router + componentes de dominio; será un cambio incremental dentro del patrón ya establecido (servicios separados, componentes puros).
