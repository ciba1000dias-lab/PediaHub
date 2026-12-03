# PEDIATRÍA HPJRM v7.0 · Backend

Primera base del backend multiusuario.

- Supabase Free: Auth + PostgreSQL + Realtime.
- GitHub Pages: frontend estático.
- El navegador usa únicamente la anon key pública.
- La service_role key nunca se coloca en el navegador ni en GitHub.
- RLS protege las tablas.

## Paso siguiente
1. Crear un proyecto gratuito en Supabase.
2. Abrir SQL Editor.
3. Ejecutar schema.sql completo.
4. Crear usuarios en Authentication.
5. Crear sus perfiles en public.profiles con el rol correspondiente.
6. Configurar URL + anon key en el frontend.

Antes de introducir pacientes reales, probar RLS con una cuenta de guardia y otra de jefe.
