# RedMédica

Sistema de gestión clínica con cuatro aplicaciones web (Vue 3 + TypeScript + Vite) que se conectan directamente a **Supabase** (Postgres, Auth, Storage, Realtime y Edge Functions). No hay un servidor de aplicación propio: toda la lógica de negocio y los permisos viven en la base de datos (funciones RPC y políticas RLS), y unas pocas tareas de servidor corren como Edge Functions.

| App | Para quién | Puerto en desarrollo | Puerto en Docker |
|---|---|---|---|
| `apps/staff` | Plataforma del personal de la clínica: agenda, urgencias, hospitalización, pacientes, resultados, cuentas, administración, usuarios | 5174 | 8081 |
| `apps/portal` | Portal del paciente ("Mi salud"): citas, ficha, resultados, recetas, chat, teleconsultas | 5176 | 8082 |
| `apps/directorio` | Directorio público de médicos y documentación de la API (`/api-docs/`) | 5175 | 8083 |
| `apps/verificar` | Verificación pública de certificados | 5173 | 8084 |

---

## Estructura del repositorio

```
.
├── apps/                     # Las 4 aplicaciones (cada una se compila y despliega por separado)
│   ├── staff/src/
│   │   ├── core/             # Arranque, sesión, permisos por rol, marca, utilidades
│   │   ├── components/       # Componentes propios de la app
│   │   └── modules/          # Un módulo por área: agenda, urgencia, hospitalizacion, pacientes,
│   │                         # resultados, cuentas, administracion, usuarios, plataforma, etc.
│   ├── portal/src/modules/   # inicio, ficha, historia, resultados, recetas, chat, teleconsultas, etc.
│   ├── directorio/
│   │   └── public/api-docs/  # Documentación de la API pública (openapi.yaml + visor)
│   └── verificar/
├── packages/                 # Código compartido entre las apps (workspace pnpm)
│   ├── supabase-client/      # Cliente de Supabase configurado (URL y clave por defecto)
│   ├── supabase-types/       # Tipos TypeScript generados desde el esquema de la base
│   ├── data-access/          # Acceso a datos común
│   ├── ui-kit/               # Componentes, estilos y recursos de marca (logos)
│   ├── date-utils/           # Fechas y zonas horarias
│   ├── domain-consentimiento/
│   ├── domain-encuentro/
│   └── domain-marca/         # Marca por clínica (colores, logo, subdominio)
├── supabase/
│   ├── functions/            # Edge Functions (Deno) — ver "Edge Functions"
│   └── restauracion/         # SQL para levantar la base en un proyecto nuevo — ver "Base de datos"
├── docker/
│   ├── Dockerfile            # Build genérico: una imagen nginx por app (ARG APP)
│   ├── nginx.conf            # nginx de cada app (SPA + /health)
│   └── nginx-puerta.conf     # Proxy que junta las 4 apps bajo un solo dominio
├── docker-compose.yml        # Las 4 apps en localhost:8081-8084
├── docker-compose.ngrok.yml  # Las 4 apps bajo un solo dominio (demos / pruebas)
├── scripts/ngrok.sh          # Levanta docker-compose.ngrok.yml y abre un túnel ngrok
├── pruebas-e2e/              # Pruebas en navegador (Playwright), fuera del workspace
├── .github/workflows/ci.yml  # CI: lint + typecheck + tests en cada push a main y en cada PR
├── .env.example              # Plantilla de variables de entorno
├── turbo.json                # Tareas de Turborepo
└── pnpm-workspace.yaml
```

## Requisitos

- **Node.js 22** (mínimo 20) y **pnpm 11** (`corepack enable` lo activa con la versión fijada en `package.json`).
- **Docker** y Docker Compose para el despliegue con contenedores.
- **Supabase CLI** para desplegar Edge Functions y restaurar la base.
- Un proyecto de **Supabase** con el esquema de RedMédica (ver "Base de datos").

---

## Desarrollo local

```bash
corepack enable
pnpm install
cp .env.example .env        # completar lo necesario (ver "Variables de entorno")

pnpm dev                                  # las 4 apps a la vez
pnpm --filter @redmedica/staff dev        # una sola app
```

Comandos de calidad (los mismos que corre el CI):

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build          # compila las 4 apps en apps/*/dist
```

Para regenerar los tipos de la base después de cambiar el esquema:

```bash
pnpm --filter @redmedica/supabase-types generate
```

Ese comando apunta al proyecto definido en `packages/supabase-types/package.json`. Si cambian de proyecto, actualicen ahí el `--project-id`.

## Variables de entorno

Las apps leen el `.env` de la raíz (en desarrollo, vía `envDir`) o los `ARG` de Docker (en el build de imágenes). **Todas las `VITE_*` se fijan al compilar**: si cambian, hay que volver a compilar.

| Variable | Uso | Si no se define |
|---|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase | Usa el valor por defecto de `packages/supabase-client` |
| `VITE_SUPABASE_KEY` | Clave **publicable** (`sb_publishable_…`). Nunca la `service_role`. | Igual que arriba |
| `VITE_PORTAL_URL` | URL pública del portal (enlaces desde otras apps) | `portal.html` relativo |
| `VITE_STAFF_URL` | URL pública de la plataforma del personal | `index.html` relativo |
| `VITE_DIRECTORIO_URL` | URL pública del directorio | `medicos.html` relativo |
| `VITE_DOMINIO_BASE` | Dominio propio (ej. `redmedica.app`): activa la marca por subdominio `<clinica>.<dominio>` | Solo funciona la ruta `/c/<clinica>` |
| `VITE_TURNSTILE_SITE_KEY` | Clave pública de Cloudflare Turnstile (captcha en el acceso) | Sin captcha |
| `VITE_BASE` | Ruta donde se sirve la app (ej. `/portal/`) | Raíz `/` |
| `VITE_NOTAS_DEV` | `true` muestra notas internas de desarrollo en el staff | Ocultas. **No activarlo en producción** |
| `SUPABASE_DB_URL` | Conexión directa a Postgres, solo para herramientas (tipos, volcados) | — |

> Cuando se despliega cada app en su propio dominio, **definan siempre `VITE_PORTAL_URL`, `VITE_STAFF_URL` y `VITE_DIRECTORIO_URL`** con URLs completas; los valores relativos por defecto solo sirven si todo comparte dominio.

El archivo `.env` está en `.gitignore` y nunca se sube al repositorio.

---

## Despliegue

Cada app es un sitio estático (el resultado de `vite build`). Se puede servir con los contenedores incluidos o con cualquier hosting estático.

### Opción A — Docker Compose (recomendada)

En el servidor:

```bash
git clone <url-del-repositorio> redmedica
cd redmedica
cp .env.example .env
```

Completar `.env` con, al menos:

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_KEY=sb_publishable_...
VITE_STAFF_URL=https://plataforma.<dominio>/
VITE_PORTAL_URL=https://portal.<dominio>/
VITE_DIRECTORIO_URL=https://<dominio>/
# opcionales
VITE_DOMINIO_BASE=<dominio>
VITE_TURNSTILE_SITE_KEY=0x...
```

Construir y levantar:

```bash
docker compose up -d --build              # las 4 apps
docker compose up -d --build staff        # solo una
```

Quedan en `localhost:8081` (staff), `8082` (portal), `8083` (directorio) y `8084` (verificar). Cada contenedor responde `ok` en `/health`.

Delante hace falta un proxy inverso con HTTPS (nginx, Caddy, Traefik, el balanceador del proveedor) que dirija cada dominio a su puerto. Ejemplo con Caddy:

```
plataforma.<dominio>  { reverse_proxy localhost:8081 }
portal.<dominio>      { reverse_proxy localhost:8082 }
<dominio>             { reverse_proxy localhost:8083 }
verificar.<dominio>   { reverse_proxy localhost:8084 }
```

Si se usa la marca por subdominio (`VITE_DOMINIO_BASE`), agreguen además un comodín `*.<dominio>` hacia el portal y un certificado comodín.

**Actualizar a una versión nueva:**

```bash
git pull
docker compose up -d --build
```

El build es "todo o nada": si la compilación falla (errores de tipos o de Vite), la imagen no se termina de construir y el contenedor anterior sigue sirviendo.

### Opción B — Todas las apps bajo un solo dominio

`docker-compose.ngrok.yml` compila cada app con su propia ruta y agrega un nginx "puerta" (`docker/nginx-puerta.conf`) en el puerto **8090**:

| Ruta | App |
|---|---|
| `/` | directorio (y `/api-docs/`) |
| `/portal/` | portal |
| `/staff/` | staff |
| `/verificar/` | verificar |

```bash
URL_PUBLICA=https://<dominio> docker compose -f docker-compose.ngrok.yml up -d --build
```

Sirve tal cual detrás de cualquier proxy con HTTPS apuntando al puerto 8090. Para demos rápidas con un túnel de ngrok, `scripts/ngrok.sh` hace todo (abrir el túnel, compilar con esa URL y mostrar los enlaces); `scripts/ngrok.sh parar` lo detiene.

### Opción C — Hosting estático (Netlify, Vercel, Cloudflare Pages, S3…)

Por cada app:

- **Comando de build:** `pnpm install --frozen-lockfile && pnpm --filter @redmedica/<app> build`
- **Carpeta a publicar:** `apps/<app>/dist`
- **Variables:** las `VITE_*` de la tabla anterior.
- **Reescritura SPA:** toda ruta desconocida debe devolver `/index.html` (como hace `docker/nginx.conf`).

### Después de desplegar: configuración en Supabase

En el panel de Supabase → **Authentication → URL Configuration**:

- **Site URL:** la URL del portal o del staff.
- **Redirect URLs:** agregar `https://<cada-dominio>/**` de las apps (lo necesitan "olvidé mi contraseña" y la confirmación de correo).

Si usan captcha, la clave **secreta** de Turnstile va en **Authentication → Attack Protection** (la pública va en `VITE_TURNSTILE_SITE_KEY`). Si la protección está activa en Supabase y la app no tiene la clave pública, nadie podrá iniciar sesión.

---

## Base de datos

El esquema (tablas, funciones RPC, políticas RLS, disparadores, roles y permisos) **vive en el proyecto de Supabase, no en archivos de migración de este repositorio**. Para tener una base en otro proyecto (producción propia, staging, una copia de pruebas) se vuelca el proyecto existente y se restaura en el nuevo:

```bash
# 1. Volcados del proyecto de origen (con la CLI vinculada: supabase link --project-ref <origen>)
supabase db dump --linked --role-only -f roles.sql
supabase db dump --linked -f schema.sql
supabase db dump --linked --data-only --use-copy -f data.sql   # omitir si solo quieren el esquema

# 2. Ajustes de compatibilidad
grep -v 'GRANT SET ON PARAMETER "log_min_messages"' roles.sql > roles_restaurables.sql
python3 supabase/restauracion/quitar_copy_vacios.py data.sql data_restaurable.sql

# 3. Carga, todo en UNA transacción (si algo falla, no queda nada a medias)
psql "$DB_DESTINO" --single-transaction -v ON_ERROR_STOP=1 \
  -f roles_restaurables.sql \
  -f supabase/restauracion/01_antes_del_esquema.sql \
  -f schema.sql \
  -c 'SET session_replication_role = replica' \
  -f data_restaurable.sql

# 4. Lo que el volcado NO trae
psql "$DB_DESTINO" -v url=https://<proyecto-destino>.supabase.co -v anon=<clave-publicable> \
  -f supabase/restauracion/cron_jobs.sql
psql "$DB_DESTINO" -v ON_ERROR_STOP=1 \
  -f supabase/restauracion/storage_policies.sql \
  -f supabase/restauracion/auth_triggers.sql
```

| Archivo | Por qué es necesario |
|---|---|
| `01_antes_del_esquema.sql` | **Obligatorio.** Un proyecto nuevo de Supabase da permisos amplios por defecto a `anon` y `authenticated`; sin este paso la base restaurada queda con permisos de más. |
| `cron_jobs.sql` | Tareas programadas (`pg_cron`): despacho de WhatsApp, recordatorios, cierre de controles vencidos, limpieza de la API. |
| `storage_policies.sql` | Políticas de `storage.objects` (subir fotos, logos, publicaciones). Sin ellas no se puede subir ningún archivo. |
| `auth_triggers.sql` | Disparador `on_auth_user_created`: al registrarse se crea el perfil y la clínica. |
| `quitar_copy_vacios.py` | Quita bloques `COPY` vacíos que fallan entre versiones de Storage. |

Los **archivos** de Storage (no solo sus metadatos) se copian aparte entre buckets, y la configuración de Auth (URLs, plantillas de correo, captcha) se configura en el panel.

**Tarea programada de la tasa BCV** (no está en `cron_jobs.sql`; correr después de desplegar `tasa-bcv` y de cargar `cron_jobs.sql`):

```sql
do $$
declare c text;
begin
  select command into c from cron.job where jobname = 'despachar-whatsapp';
  perform cron.schedule('tasa-bcv', '30 12,21,23 * * *',
                        replace(c, '/functions/v1/enviar-notificaciones', '/functions/v1/tasa-bcv'));
end $$;
```

> **Copias de prueba con datos reales:** no carguen el token de Meta (`META_WA_ACCESS_TOKEN`) en una copia. El despachador corre cada 2 minutos y enviaría mensajes de WhatsApp reales a los pacientes de la copia.

---

## Edge Functions

Código Deno en `supabase/functions/`. Se despliegan con la Supabase CLI:

```bash
supabase functions deploy <nombre> --project-ref <project-ref> --use-api [--no-verify-jwt]
supabase secrets set --project-ref <project-ref> CLAVE=valor ...
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` las inyecta Supabase automáticamente; no hace falta cargarlas.

| Función | Qué hace | `--no-verify-jwt` | Secretos |
|---|---|---|---|
| `api-v1` | API pública para terceros. Autenticación con clave propia `Bearer rm_…`. Contrato en `apps/directorio/public/api-docs/openapi.yaml` | **Sí** | `API_DOCS_URL` (opcional) |
| `crear-usuario` | Dirección crea cuentas del personal con contraseña temporal enviada por correo | No | `RESEND_API_KEY`, `CORREO_REMITENTE`, `STAFF_URL` |
| `cambiar-clave-inicial` | Obliga a cambiar la contraseña temporal en el primer ingreso | No | — |
| `enviar-notificaciones` | Despacha la cola de WhatsApp (la llama `pg_cron` cada 2 min) | No | `META_WA_ACCESS_TOKEN`, `META_WA_API_VERSION` |
| `whatsapp-webhook` | Recibe verificación y eventos de Meta (entregas, lecturas, respuestas) | **Sí** | `META_WA_APP_SECRET`, `META_WA_WEBHOOK_VERIFY_TOKEN` |
| `video-token` | Firma el acceso a la videoconsulta (Jitsi propio o JaaS) | No | `JITSI_DOMINIO`, `JITSI_APP_ID`, `JITSI_APP_SECRET` (o `JAAS_APP_ID`, `JAAS_KID`, `JAAS_PRIVATE_KEY`) |
| `tasa-bcv` | Registra la tasa oficial del BCV (la llama `pg_cron`) | No | — |
| `pago-flow` | Checkout alojado de Flow | **Sí** | `FLOW_API_KEY`, `FLOW_SECRET_KEY`, `FLOW_API_URL`, `PORTAL_URL` |
| `pagos-webhook` | Webhook genérico de pasarelas (`?proveedor=flow\|stripe`) | **Sí** | `FLOW_*`, `STRIPE_WEBHOOK_SECRET` |
| `salud` | Chequeo para monitores externos (UptimeRobot, Better Stack…) | **Sí** | — |

Notas:

- **WhatsApp (Meta):** registrar en la Meta App (WhatsApp → Configuration → Webhook) la URL `https://<project-ref>.supabase.co/functions/v1/whatsapp-webhook` con el mismo `META_WA_WEBHOOK_VERIFY_TOKEN`. La configuración y las plantillas de cada clínica se cargan en las tablas `whatsapp_config` y `whatsapp_plantillas`.
- **Correo (Resend):** el remitente de `CORREO_REMITENTE` debe ser de un dominio verificado en Resend. Sin estos secretos, la contraseña temporal se muestra una sola vez a quien creó la cuenta.
- **Videoconsultas:** `video-token` usa el servidor Jitsi propio si existen los secretos `JITSI_*`; si no, usa JaaS. El servidor Jitsi debe tener autenticación JWT con el mismo `JITSI_APP_SECRET` (`AUTH_TYPE=jwt`, `JWT_APP_ID` igual a `JITSI_APP_ID`) y TURN propio.
- **Pagos:** `FLOW_API_URL` apunta al sandbox de Flow por defecto; para producción, definir la URL productiva.

---

## Pruebas

- **Unitarias** (Vitest): `pnpm test`. Las corre el CI.
- **En navegador** (`pruebas-e2e/`, Playwright): recorren staff, portal y directorio creando datos reales (citas, urgencias, resultados, claves de API). **Solo deben correr contra una copia restaurada en un Supabase local, nunca contra producción.**

  ```bash
  # apps apuntando a la copia local, en los puertos que esperan las pruebas
  export VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_KEY=<anon key local> \
    VITE_STAFF_URL=http://localhost:5181/ VITE_PORTAL_URL=http://localhost:5182/ VITE_DIRECTORIO_URL=http://localhost:5183/
  pnpm --filter @redmedica/staff exec vite --port 5181 &
  pnpm --filter @redmedica/portal exec vite --port 5182 &
  pnpm --filter @redmedica/directorio exec vite --port 5183 &

  cd pruebas-e2e && npm install && npx playwright install chromium
  CLAVE_COPIA=<contraseña de las cuentas demo en la copia> ./correr_todo.sh
  ```

## CI

`.github/workflows/ci.yml` instala dependencias y corre `lint`, `typecheck` y `test` en cada push a `main` y en cada pull request. No despliega: el despliegue se hace con alguna de las opciones de arriba.

## Seguridad

- Las apps solo usan la clave **publicable** de Supabase; la seguridad la imponen las políticas RLS y las funciones de la base. La clave `service_role` **nunca** va en el frontend ni en `.env` de las apps: solo existe como secreto de las Edge Functions.
- Los secretos de terceros (Meta, Resend, Flow, Stripe, Jitsi) se cargan con `supabase secrets set` y no se guardan en el repositorio.
- No activen `VITE_NOTAS_DEV` en builds que usen las clínicas.
