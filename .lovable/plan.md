# Plan de pruebas — Emisión de Inventario y Cronograma

## Objetivo
Validar que los informes consolidados PDF (Inventario y Cronograma) se generen correctamente desde el panel de administración, con datos reales de IndexedDB, formato de membrete institucional y cálculo correcto de próximos mantenimientos.

## Alcance
- Ruta afectada: `/admin`
- Módulos involucrados: `src/routes/admin.tsx`, `src/lib/pdf-consolidado.ts`, `src/lib/db.ts`, datos locales de clientes/áreas/equipos.
- No incluye cambios de código en esta iteración; solo validación funcional y ajustes si se detectan defectos.

## Precondiciones
1. Tener un usuario con rol `ADMIN` autenticado.
2. Tener al menos un `Cliente` y un `Equipo` asociado en IndexedDB.
3. Para el cronograma, el equipo debe tener `fecha_ultimo_mantenimiento` y `periodicidad_sugerida_meses`.

## Casos de prueba

### 1. Creación de datos de prueba
- Ir a `/admin`.
- Crear un cliente con razón social "Hospital de Prueba" y RUC "1234567890001".
- Verificar que el cliente aparezca en la lista.
- Crear equipos asociados a ese cliente (vía wizard de reporte o directamente en IndexedDB / inventario):
  - Equipo 1: descripción "Monitor de signos vitales", marca "Philips", modelo "MX450", serie "SN12345", activo fijo "ACT-001", estado "OPERATIVO", periodicidad 6 meses, último mantenimiento hace 2 meses.
  - Equipo 2: descripción "Desfibrilador", marca "Zoll", modelo "X Series", serie "SN67890", activo fijo "ACT-002", estado "OPERATIVO_CON_OBSERVACIONES", periodicidad 12 meses, último mantenimiento hace 11 meses.
  - Equipo 3: descripción "Mesa de operaciones", marca "-", modelo "-", serie "N/A", activo fijo "ACT-003", estado "NO_OPERATIVO", sin fecha de último mantenimiento.
- Crear al menos un área "UCI" y asignar Equipo 1 y 2 a esa área.

### 2. Generación de PDF de Inventario
- En `/admin`, localizar la tarjeta del cliente "Hospital de Prueba".
- Hacer clic en "Generar PDF de Inventario".
- Verificar que se descargue un archivo con nombre: `INVENTARIO DE EQUIPOS MEDICOS - Hospital de Prueba.pdf`.
- Abrir el PDF y validar:
  - Membrete con logo TB, nombre "TÍO BIOMÉDICO", título "INVENTARIO DE EQUIPOS MÉDICOS".
  - Datos del establecimiento: razón social, RUC/CI, ciudad, dirección.
  - Tabla con columnas: Ítem, Descripción, Marca, Modelo, Nº de serie, Código bien/activo, Asignado a/Ubicación, Estado actual.
  - Los 3 equipos listados con estados traducidos (Operativo, Operativo con observaciones, No operativo).
  - Ubicación resuelta correctamente para equipos con área asignada.
  - Pie de página con firmas: "Técnico Responsable" y "Responsable de Equipos".
  - Si el cliente no tiene equipos, debe mostrarse toast "Este establecimiento no tiene equipos registrados" y NO descargar PDF.

### 3. Generación de PDF de Cronograma
- En `/admin`, localizar la tarjeta del cliente "Hospital de Prueba".
- Hacer clic en "Generar PDF de Cronograma de Mantenimiento".
- Verificar que se descargue un archivo con nombre: `PLAN DE MANTENIMIENTO DE EQUIPOS MEDICOS - Hospital de Prueba.pdf`.
- Abrir el PDF y validar:
  - Membrete idéntico al de inventario pero con título "PLAN DE MANTENIMIENTO DE EQUIPOS MÉDICOS".
  - Tabla con columnas: Ítem, Nombre del equipo, Estado, Marca, Modelo, Serie, Código bien, Mtto. actual, Próximo mtto., Cant., Mtto. prev., Mtto. corr.
  - Fecha tentativa de próximo mantenimiento calculada como `fecha_ultimo_mantenimiento + periodicidad_sugerida_meses`.
  - Equipo sin fecha de último mantenimiento debe mostrar "-" en próximo mtto.
  - Columnas MP y MC renderizadas como `[ X ]` / `[   ]`.
  - Pie de página con firmas.

### 4. Prueba offline
- Desconectar la red del navegador (DevTools > Network > Offline).
- Refrescar `/admin`.
- Intentar generar inventario y cronograma.
- Resultado esperado: los PDFs se generan con datos locales de IndexedDB; no se requiere conexión a Supabase para esta funcionalidad.

### 5. Pruebas de borde
- Cliente sin equipos: toast de error, sin descarga.
- Cliente con 20+ equipos: verificar paginación automática del PDF y que el encabezado de tabla se repita en cada página.
- Equipos con campos opcionales vacíos (marca, modelo, serie, activo fijo): deben mostrarse como "-" o "N/A" sin romper el layout.

### 6. Validación visual y de estilo
- El PDF usa orientación landscape A4.
- Colores del membrete: azul #0057B8 y turquesa #00A6A6.
- Encabezados de tabla con fondo azul quirúrgico #1A365D y texto blanco.
- Filas con fondo alternado y bordes grises #D9E2EC.
- Texto legible, sin corte de columnas ni solapamiento.

## Criterios de aceptación
- [ ] PDF de inventario descarga y contiene los datos esperados.
- [ ] PDF de cronograma descarga y calcula próximos mantenimientos correctamente.
- [ ] Funciona offline usando IndexedDB.
- [ ] Casos de borde (sin equipos, campos vacíos, muchos equipos) se comportan correctamente.
- [ ] Estilo visual coincide con el design system de Tío Biomédico.

## Notas
- Los reportes se generan únicamente desde el panel `/admin`, que requiere rol `ADMIN`.
- Si se detecta un defecto durante las pruebas, se creará una tarea de corrección separada con el caso exacto reproducido.
