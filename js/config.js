/* Conexión con Supabase.
   Copia estos dos valores desde: Supabase → tu proyecto → Project Settings → API (o "Connect").
   - url:     Project URL           (ej. https://abcdefghijkl.supabase.co)
   - anonKey: clave "anon public" o "publishable"
   La clave anon/publishable es PÚBLICA por diseño: la seguridad la dan las reglas RLS de supabase/schema.sql.
   NUNCA pongas aquí la clave "service_role" / "secret". */
window.CERRAO_SUPABASE = {
  url: 'https://calinvrhbltpggzmlxbp.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNhbGludnJoYmx0cGdnem1seGJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwODE3MzEsImV4cCI6MjExMTY1NzczMX0.CWTegpwGWC2c7OUwpXQL6nfguLTZOJOOtT18FbzJxlw',
};
