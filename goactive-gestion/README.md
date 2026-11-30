# GoActive Gestión

App privada de **GoActive Fisioterapia** para llevar la agenda, recibir las solicitudes de cita que llegan
desde la web y tener a mano los datos de contacto de los pacientes.

- **`index.html`** — la app de Edu: Agenda (día y semana), Solicitudes, Pacientes y Ajustes. Instalable en el móvil.
- **`reservar.html`** — la página pública donde el paciente elige servicio, día y hora y pide la cita.
- **Frontend**: web estática (Preact + htm, sin compilación), como `social-hub/`. **Backend**: Supabase.

## Cómo funciona una reserva

1. El paciente abre `reservar.html`, elige servicio, día y un hueco libre, y deja nombre y teléfono.
2. La cita entra como **pendiente**. Ese hueco deja de ofrecerse a otras personas.
3. A Edu le salta un aviso y la ve en **Solicitudes**: la confirma o la rechaza, y con un toque abre WhatsApp
   con el mensaje ya escrito para avisar al paciente.

Los huecos salen del **horario**, la **duración del servicio**, las citas ya dadas y las **ausencias** (vacaciones).
Todo eso lo configura Edu en **Ajustes**. Las horas son siempre las de Canarias.

Las reservas online empiezan **cerradas**: mientras lo estén, la página de reserva solo muestra el teléfono.
Se abren desde Ajustes cuando el horario y los servicios estén revisados.

## Modo demo

Mientras `config.js` no tenga los datos de Supabase, la app funciona con datos de ejemplo guardados en el
propio navegador. Sirve para enseñarla y probarla; nada sale del dispositivo. Abre `index.html` y
`reservar.html` en el mismo navegador para ver cómo una solicitud llega a la app.

## Puesta en marcha (unos 15 minutos, una sola vez)

### 1. Crear la base de datos
1. En <https://supabase.com> → **New project** (plan gratuito). Región: *West EU (Ireland)* o *Frankfurt*.
2. **SQL Editor → New query** → pega entero [`supabase/setup.sql`](supabase/setup.sql) → **Run**.
3. **Authentication → Sign In / Providers → Email**: deja *Email* activado y **desactiva «Allow new users to sign up»**.

### 2. Crear el usuario de Edu
**Authentication → Users → Add user → Create new user** (marca *Auto Confirm User*) con su correo y una contraseña.
El **primer** usuario que se crea es el único con acceso a los datos. Si más adelante hace falta otra persona,
se crea su usuario y se añade a mano: `insert into public.staff (user_id, email) select id, email from auth.users where email = '…';`

### 3. Conectar la app
En Supabase → **Project Settings → API** copia *Project URL* y la clave **anon / publishable** y pégalas en
[`config.js`](config.js). Son públicas por diseño; **nunca** pongas ahí la *service_role key*.

### 4. Publicar
Fusiona la rama en la que publica GitHub Pages. La app queda en `…/Web/goactive-gestion/` y la reserva en
`…/Web/goactive-gestion/reservar.html`. En Supabase → **Authentication → URL Configuration** pon esa dirección
como *Site URL*.

### 5. Enlazar la web
Ya está hecho: en la copia publicada (`goactive-web/`), el botón «Reserva tu cita» abre `reservar.html`.
Mientras no se complete el paso 3, esa página funciona en modo demo y **las solicitudes no llegan a nadie**.

### 6. Avisos con la app cerrada (opcional)
Sin este paso, los avisos solo saltan con la app abierta.
1. Genera las claves: `npx web-push generate-vapid-keys`.
2. Pon la **pública** en `config.js` → `vapidPublicKey`.
3. Despliega la función: `supabase functions deploy send-push --no-verify-jwt` y guarda sus secretos:
   `supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:correo@ejemplo.com PUSH_SECRET=una-clave-larga`
4. En **SQL Editor**: `insert into private.settings values ('push_url', 'https://TU-PROYECTO.supabase.co/functions/v1/send-push'), ('push_secret', 'la-misma-clave-larga');`
5. En el móvil de Edu: abrir la app, **añadirla a la pantalla de inicio** (en iPhone es obligatorio) y pulsar
   **Ajustes → Activar avisos en este dispositivo**.

## Datos y privacidad

- La app guarda **solo datos de contacto y citas**: nombre, teléfono, correo opcional y un comentario breve.
  No está pensada para historia clínica; las notas del paciente son administrativas y así se indica en pantalla.
- La página pública **no puede leer ninguna tabla**. Solo llama a tres funciones: qué servicios hay, qué huecos
  quedan libres y enviar una solicitud. Nunca ve nombres ni la agenda.
- Las solicitudes tienen freno contra abusos: validación de datos, trampa para bots, máximo de dos pendientes
  por teléfono y de veinte solicitudes web por hora.
- Antes de abrir las reservas al público, la clínica debe tener su texto de protección de datos (responsable,
  finalidad, derechos) y enlazarlo junto a la casilla de consentimiento de `app/book.js`.

## Estructura

```
index.html · reservar.html · styles.css · config.js · sw.js · manifest.webmanifest
app/main.js    app privada (pantallas)
app/book.js    página de reserva
app/data.js    datos: Supabase o modo demo, misma interfaz
app/time.js    fechas en hora de Canarias y cálculo de huecos
app/ui.js      piezas de interfaz compartidas
app/push.js    avisos
supabase/setup.sql                 tablas, permisos y funciones públicas
supabase/functions/send-push/      envío de avisos push
```
