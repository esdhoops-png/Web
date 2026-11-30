// Configuración de GoActive Gestión.
// Estos dos valores son PÚBLICOS por diseño: la seguridad la ponen el inicio de sesión
// y los permisos de la base de datos. Nunca pongas aquí la "service_role key".
// Mientras estén vacíos, la app funciona en MODO DEMO (datos de ejemplo guardados en este navegador).
window.GA_CONFIG = {
  // Supabase → Project Settings → API
  supabaseUrl: '',
  supabaseAnonKey: '',

  // Clave pública VAPID para los avisos push (ver README, apartado «Avisos»)
  vapidPublicKey: '',

  // Datos que ve el paciente en la página de reserva
  siteUrl: '../goactive-web/',
  clinic: 'GoActive Fisioterapia',
  phone: '672 09 50 53',
  address: 'C. Concejal García Feo, 3 · 35011 Las Palmas de Gran Canaria'
};
