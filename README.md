# Tío Biomédico Pro

Crea una Progressive Web App (PWA) responsiva para gestión de mantenimiento biomédico llamada "Tío Biomédico". Debe ser 100% OFFLINE-FIRST usando IndexedDB como almacenamiento local persistente y sincronizarse automáticamente con Supabase al recuperar red.

APLICA EL TIOBIOMED DESIGN SYSTEM:

- Azul Biomédico (#0057B8): Botones principales, estados activos y navegación.

- Turquesa Biomédico (#00A6A6): Acentos positivos e indicadores de éxito.

- Azul Quirúrgico Profundo (#1A365D): Encabezados, títulos de sección y tarjetas.

- Gris Titanio (#5F6C7B) y Gris Clínico (#D9E2EC): Textos secundarios y bordes.

- Blanco Clínico (#F8FAFC): Fondo general.

ESTRUCTURA DE PANTALLAS Y NAVEGACIÓN:

1. Dashboard / Home:

- Indicadores superiores: Reportes Pendientes de Sync, Equipos Registrados, Mantenimientos Completados.

- Lista de reportes con badges de estado (BORRADOR, PENDIENTE_SYNC, SINCRONIZADO).

- Botón flotante destacado: "+ Nuevo Reporte".

2. Wizard de Reporte de Mantenimiento (9 Pasos con guardado automático local en IndexedDB):

- PASO 1 (Datos Generales - REVISION COMPLETA):

  * Cliente, Área y Equipo (Búsqueda autocompletada con botones inline "+ Crear Cliente", "+ Crear Área", "+ Registrar Equipo").

  * Ubicación y Contacto: Campo "Ciudad" y campo "Responsable / Encargado del Equipo".

  * Especificaciones del Equipo (Campos visibles y editables): Marca, Modelo, Número de Serie y Activo Fijo.

  * Tipo de Servicio: Selector desplegable con tres opciones: "Mantenimiento Preventivo (MP)", "Mantenimiento Correctivo (MC)" y "Visita Técnica (VT)".

  * Cobertura: Selector entre "Garantía" y "Contrato".

  * Periodicidad de Próximo Mantenimiento: Selector desplegable con opciones exactas: "3 meses", "4 meses", "6 meses" y "12 meses".

- PASO 2 (Voltajes): Formulario para Fase-Neutro, Fase-Tierra y Neutro-Tierra (valor + observación).

- PASO 3 (Revisión General): Checklist fijo numerado del 4 al 21 (mutuamente excluyentes OK/FALLA + observación por ítem).

- PASO 4 (Sección 3 - Software y Accesorios): Toggle activable para ítems 22 al 27 (SI/NO + detalle dinámico). Si no se activa, se omite.

- PASO 5 (Trabajo Realizado y Estado Final): Selector de Estado Final (Operativo, Operativo con obs, No operativo, Pendiente repuestos, Pendiente intervención) + campo de texto amplio para observaciones de trabajo realizado.

- PASO 6 (Recomendaciones y Herramientas): Campo de texto para recomendaciones + lista dinámica para instrumentación utilizada (Nombre, Marca, Modelo, Serie, Obs).

- PASO 7 (Memoria Fotográfica): Captura y carga de mínimo 4 y máximo 8 fotografías. Compresión automática en el cliente, numeración automática ("Figura 1", "Figura 2"), leyenda manual obligatoria por foto y ordenamiento por arrastre.

- PASO 8 (Firmas): Canvas táctil para firma digital. Hasta 2 técnicos (principal autocompletado) y hasta 2 representantes del establecimiento (Nombre, Cargo y Firma).

- PASO 9 (Revisión y Generación de PDF): Botón "Finalizar Reporte" con validación de campos obligatorios. Generación automática en cliente con jsPDF usando la nomenclatura `REPORTE_{00000}_{DESCRIPCION_EQUIPO}.pdf`.

3. Inventario Vivo y Cronograma:

- Vista de búsqueda y filtros de equipos. Muestra la Fecha de Último Mantenimiento y calcula la Fecha de Próximo Mantenimiento según la periodicidad seleccionada (3, 4, 6 o 12 meses).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c0d57589-4fb5-4c5b-a53f-c8d0b6f201d4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
