# Cerrao · Sistema de cotizaciones

Aplicación web para crear, enviar y hacer seguimiento de cotizaciones, con usuarios (vendedores) y un administrador.

## Cómo usarlo

Abre `index.html` en Chrome, Edge o Firefox. No requiere instalación.

La primera vez se crea la cuenta del **administrador**, que luego registra a los vendedores desde **Usuarios**.

## Módulos

- **Panel**: monto en seguimiento, cerrado del mes, tasa de cierre, embudo por estado, cotizaciones por vencer y (admin) rendimiento por usuario.
- **Cotizaciones**: búsqueda, filtros por estado/usuario, duplicar, historial de estados. Las enviadas pasan a *vencida* al superar su validez.
- **Editor**: ítems del catálogo o líneas libres, descuento por línea y global, impuesto configurable, totales en vivo.
- **Documento imprimible / PDF** (A4): logo, datos de empresa y cliente, monto en letras, condiciones y firma del vendedor.
- **Clientes** (compartidos) y **Productos** (propios de cada usuario).
- **Usuarios** y **Configuración** (sólo admin): empresa, logo, moneda, impuesto, numeración, respaldo JSON.

## Estructura

```
index.html      Estructura de la app
css/styles.css  Estilos (incluye estilos de impresión)
js/app.js       Lógica: datos, sesión, vistas
```

## Limitaciones actuales (versión sin servidor)

- Los datos se guardan en el `localStorage` **del navegador**: sólo se comparten entre usuarios que usen el mismo equipo y navegador.
- El login organiza el acceso, pero **no es seguridad real**: las contraseñas se guardan cifradas (SHA-256 con sal), pero alguien con acceso al navegador puede manipular los datos.
- Exporta respaldos con frecuencia desde **Configuración → Respaldo de datos**. Los archivos `cerrao-respaldo-*.json` están excluidos de Git: no los subas al repositorio.

## Próximo paso

Migrar el almacenamiento a un backend con login real (Supabase o PHP + MySQL) para uso multiusuario desde distintos equipos.
