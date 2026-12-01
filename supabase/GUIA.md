# Conectar Cerrao a Supabase (una sola vez)

## 1. Crear el proyecto
1. Entra a <https://supabase.com> y crea una cuenta (puedes usar tu cuenta de GitHub).
2. **New project** → nombre: `cerrao` → crea una contraseña de base de datos (guárdala) → región: **South America (São Paulo)** → **Create new project**.
3. Espera 1–2 minutos a que termine de crearse.

## 2. Crear las tablas y la seguridad
1. Menú izquierdo → **SQL Editor** → **New query**.
2. Copia y pega TODO el contenido de [`schema.sql`](schema.sql) y presiona **Run**.
3. Debe decir *Success. No rows returned*.

## 3. Ajustar el login
Menú → **Authentication**:
1. **Sign In / Providers → Email**: desactiva **Confirm email** y guarda.
   (Así los usuarios que crea el administrador pueden ingresar de inmediato. Deja activado **Allow new users to sign up**: Cerrao lo necesita para crear usuarios; quien se registre por su cuenta queda inactivo.)
2. **URL Configuration → Site URL**: pon la dirección donde quedará publicado Cerrao, por ejemplo `https://jffernandezs.github.io/cerrao/`. Agrégala también en **Redirect URLs**. (Sirve para los correos de "restablecer contraseña".)

## 4. Copiar los datos de conexión
- **Project URL**: botón **Connect** (arriba) → *App Frameworks*, o **Integrations → Data API → API URL** (sin el `/rest/v1/` final) → `https://xxxxxxxx.supabase.co`
- **Clave pública**: engranaje ⚙ **Project Settings → API Keys** → pestaña **Legacy API Keys** → **anon public** (empieza con `eyJ`). Si no existe, la **Publishable key** (`sb_publishable_…`).

Pégalos en [`../js/config.js`](../js/config.js). Esa clave es pública por diseño: lo que protege los datos son las reglas de `schema.sql`.
**Nunca** uses la clave `service_role` / `secret` en Cerrao.

## 5. Primer ingreso
Abre Cerrao: como no hay usuarios, te pedirá crear la cuenta del **administrador** (el primer usuario registrado es el admin).
Luego, en **Mi empresa → Respaldo de datos → Importar respaldo**, puedes traer los datos de la versión anterior.

## Plan gratuito: tenlo en cuenta
- Un proyecto sin actividad durante 7 días se **pausa**; se reactiva desde el panel de Supabase.
- El plan gratuito no incluye copias de seguridad automáticas descargables: usa **Descargar respaldo** de vez en cuando.
