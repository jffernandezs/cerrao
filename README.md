# Cerrao · Sistema de cotizaciones

Aplicación web para crear, enviar y hacer seguimiento de cotizaciones, con usuarios (vendedores) y un administrador.

## Cómo funciona

- **Frontend**: HTML/CSS/JS estático, publicado en GitHub Pages.
- **Login y base de datos**: [Supabase](https://supabase.com). Cada usuario sólo puede leer y modificar sus datos (reglas RLS en `supabase/schema.sql`); el admin, todo.

Para conectarlo a tu proyecto Supabase sigue [`supabase/GUIA.md`](supabase/GUIA.md) y completa `js/config.js`.

La primera vez se crea la cuenta del **administrador**, que luego registra a los vendedores desde **Usuarios**.

## Módulos

- **Panel**: monto en seguimiento, cerrado del mes, tasa de cierre, embudo por estado, cotizaciones por vencer y (admin) rendimiento por usuario.
- **Cotizaciones**: búsqueda, filtros por estado/usuario, duplicar, historial de estados. Las enviadas pasan a *vencida* al superar su validez.
- **Editor**: ítems del catálogo o líneas libres, descuento por línea y global, impuesto configurable, totales en vivo.
- **Documento imprimible / PDF** (A4): logo, datos de empresa y cliente, monto en letras, condiciones y firma del vendedor.
- **Clientes** y **Productos**: privados de cada usuario (los vendedores no se ven entre sí).
- **Mi empresa** (cada usuario): razón social, RUC, logo, moneda, impuesto, numeración propia y textos de sus cotizaciones.
- **Usuarios** y **respaldo JSON** (sólo admin). El admin ve y edita todo.

## Respaldos

Descarga respaldos de vez en cuando desde **Mi empresa → Respaldo de datos** (admin). Los archivos `cerrao-respaldo-*.json` están excluidos de Git: no los subas al repositorio.

## Estructura

```
index.html            Estructura de la app
css/styles.css        Estilos (incluye impresión)
js/config.js          URL y clave pública de Supabase
js/app.js             Lógica: sesión, datos, vistas
supabase/schema.sql   Tablas, reglas de seguridad (RLS) y triggers
supabase/GUIA.md      Pasos para crear el proyecto en Supabase
```
