# Build genérico para cualquiera de las 4 apps del monorepo (T0.9).
#
# Uso directo:  docker build --build-arg APP=staff -f docker/Dockerfile -t redmedica-staff .
# Uso normal:   docker compose build staff   (docker-compose.yml ya pasa el ARG correcto)
#
# "Todo o nada": si `pnpm --filter ... build` falla (vue-tsc o vite), la imagen
# nunca se termina de construir — el contenedor/versión anterior sigue corriendo.

FROM node:22-alpine AS deps
RUN corepack enable
WORKDIR /repo

# Solo los manifiestos primero, para cachear `pnpm install` entre builds.
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json ./
COPY packages/supabase-client/package.json packages/supabase-client/package.json
COPY packages/ui-kit/package.json packages/ui-kit/package.json
COPY packages/data-access/package.json packages/data-access/package.json
COPY packages/date-utils/package.json packages/date-utils/package.json
COPY apps/staff/package.json apps/staff/package.json
COPY apps/portal/package.json apps/portal/package.json
COPY apps/directorio/package.json apps/directorio/package.json
COPY apps/verificar/package.json apps/verificar/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS build
ARG APP
# Opcionales — mismo default que packages/supabase-client si se dejan vacíos.
# Se pasan por ARG/ENV, nunca copiando .env a la imagen (ese archivo también
# tiene SUPABASE_DB_URL, que no debe terminar en ninguna capa de la imagen).
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_KEY
ENV VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
ENV VITE_SUPABASE_KEY=${VITE_SUPABASE_KEY}
# Dónde vive el portal del paciente (enlaces del directorio y del staff). Vacío = `portal.html` relativo.
ARG VITE_PORTAL_URL
ENV VITE_PORTAL_URL=${VITE_PORTAL_URL}
# Dónde vive la plataforma del personal ("Quiero sumar mi clínica"). Vacío = `index.html` relativo.
ARG VITE_STAFF_URL
ENV VITE_STAFF_URL=${VITE_STAFF_URL}
# Dónde vive el directorio (sirve también la documentación de la API, `api-docs/`). Vacío = `medicos.html` relativo.
ARG VITE_DIRECTORIO_URL
ENV VITE_DIRECTORIO_URL=${VITE_DIRECTORIO_URL}
# Clave pública de Cloudflare Turnstile (captcha del acceso). Vacío = sin captcha.
ARG VITE_TURNSTILE_SITE_KEY
ENV VITE_TURNSTILE_SITE_KEY=${VITE_TURNSTILE_SITE_KEY}
# Dominio propio (ej. redmedica.cl): activa la marca por subdominio (<clinica>.redmedica.cl). Vacío = solo /c/<clinica>.
ARG VITE_DOMINIO_BASE
ENV VITE_DOMINIO_BASE=${VITE_DOMINIO_BASE}
# Ruta donde se sirve la app (ej. /portal/ detrás de un único dominio). Vacío = raíz.
ARG VITE_BASE
ENV VITE_BASE=${VITE_BASE}
# true = muestra las notas de desarrollo (`NotaDev`) en el build. Nunca en el de clientes.
ARG VITE_NOTAS_DEV
ENV VITE_NOTAS_DEV=${VITE_NOTAS_DEV}
COPY packages ./packages
COPY apps/${APP} ./apps/${APP}
RUN pnpm --filter @redmedica/${APP} build

FROM nginx:1.27-alpine AS runtime
ARG APP
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/${APP}/dist /usr/share/nginx/html
EXPOSE 80
