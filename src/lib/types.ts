export type EstadoReporte = "BORRADOR" | "PENDIENTE_SYNC" | "SINCRONIZADO";
export type ServicioTipo = "MP" | "MC" | "VT";
export type ContratoTipo = "Garantia" | "Contrato";
export type EstadoEquipo =
  | "OPERATIVO"
  | "OPERATIVO_CON_OBSERVACIONES"
  | "NO_OPERATIVO"
  | "PENDIENTE_REPUESTOS"
  | "PENDIENTE_INTERVENCION";

export const ESTADOS_FINALES: { value: EstadoEquipo; label: string }[] = [
  { value: "OPERATIVO", label: "Operativo" },
  { value: "OPERATIVO_CON_OBSERVACIONES", label: "Operativo con observaciones" },
  { value: "NO_OPERATIVO", label: "No operativo" },
  { value: "PENDIENTE_REPUESTOS", label: "Pendiente de repuestos" },
  { value: "PENDIENTE_INTERVENCION", label: "Pendiente de intervención" },
];

export const SERVICIOS: { value: ServicioTipo; label: string }[] = [
  { value: "MP", label: "Mantenimiento Preventivo (MP)" },
  { value: "MC", label: "Mantenimiento Correctivo (MC)" },
  { value: "VT", label: "Visita Técnica (VT)" },
];

export const PERIODICIDADES = [3, 4, 6, 9, 12];

export const MAGNITUDES = ["%O2", "mmHg", "°C", "bpm", "rpm", "mL/h", "Joules", "V", "otro"];

export const PARAMETROS = [
  "Saturación de oxígeno",
  "Presión no invasiva",
  "Temperatura",
  "Frecuencia cardíaca",
  "Frecuencia respiratoria",
  "Flujo",
  "Energía entregada",
  "Otro",
];

export const CHECKLIST_ITEMS: { n: number; texto: string }[] = [
  { n: 4, texto: "Inspección visual general del equipo" },
  { n: 5, texto: "Limpieza externa de carcasa y superficies" },
  { n: 6, texto: "Limpieza interna y remoción de polvo" },
  { n: 7, texto: "Revisión de cable de alimentación y enchufe" },
  { n: 8, texto: "Revisión de fusibles y protecciones eléctricas" },
  { n: 9, texto: "Verificación de conexión a tierra" },
  { n: 10, texto: "Revisión de tarjetas electrónicas y conectores" },
  { n: 11, texto: "Revisión de fuente de poder" },
  { n: 12, texto: "Revisión de batería / respaldo de energía" },
  { n: 13, texto: "Verificación de teclado, perillas y controles" },
  { n: 14, texto: "Verificación de pantalla / display e indicadores" },
  { n: 15, texto: "Revisión de sensores y transductores" },
  { n: 16, texto: "Revisión de accesorios y cables de paciente" },
  { n: 17, texto: "Lubricación de partes móviles" },
  { n: 18, texto: "Ajuste de partes mecánicas y tornillería" },
  { n: 19, texto: "Verificación de alarmas audibles y visuales" },
  { n: 20, texto: "Pruebas funcionales / calibración" },
  { n: 21, texto: "Prueba final de funcionamiento con carga" },
];

export const SECCION3_ITEMS: { n: number; texto: string }[] = [
  { n: 22, texto: "¿El equipo cuenta con software instalado?" },
  { n: 23, texto: "¿Se realizó actualización de software / firmware?" },
  { n: 24, texto: "¿Se realizó respaldo de configuración o datos?" },
  { n: 25, texto: "¿El equipo cuenta con licencia vigente?" },
  { n: 26, texto: "¿Se verificaron los accesorios entregados con el equipo?" },
  { n: 27, texto: "¿Se requiere reposición de accesorios o consumibles?" },
];

export interface Cliente {
  id: string;
  razon_social: string;
  ruc_cedula: string;
  contacto_nombre?: string;
  contacto_telefono?: string;
  email?: string;
  direccion?: string;
  ciudad?: string;
  _dirty?: boolean;
}

export interface Area {
  id: string;
  cliente_id: string;
  nombre: string;
  _dirty?: boolean;
}

export interface CatalogoEquipo {
  id: string;
  categoria: string;
  nombre: string;
}

export interface CatalogoEstablecimiento {
  id: string;
  nombre: string;
  ubicacion_ciudad: string;
}

export interface PruebaMetrologia {
  id: string;
  nro_prueba: number;
  parametro_medido: string;
  magnitud_parametro: string;
  valor_configurado: string;
  valor_medido: string;
  observaciones: string;
}

export interface Repuesto {
  id: string;
  cantidad: number;
  numero_parte: string;
  descripcion: string;
  observaciones: string;
}


export interface Equipo {
  id: string;
  cliente_id: string;
  area_id: string;
  descripcion: string;
  catalogo_equipo_id?: string | null;
  es_personalizado?: boolean;
  marca?: string;
  modelo?: string;
  serie?: string;
  activo_fijo?: string;
  periodicidad_sugerida_meses: number;
  fecha_ultimo_mantenimiento?: string | null;
  fecha_proximo_mantenimiento?: string | null;
  estado_actual: EstadoEquipo;
  _dirty?: boolean;
}

export interface Voltaje {
  tipo: "fase_neutro" | "fase_tierra" | "neutro_tierra";
  valor: string;
  observacion: string;
}

export interface ActividadChecklist {
  numero_actividad: number;
  resultado: "OK" | "FALLA" | "NA" | null;
  observacion: string;
}

export interface Seccion3Respuesta {
  numero_actividad: number;
  respuesta: "SI" | "NO" | "NA" | null;
  detalle: string;
}

export interface Herramienta {
  id: string;
  nombre: string;
  marca: string;
  modelo: string;
  serie: string;
  observacion: string;
}

export interface Fotografia {
  id: string;
  orden: number;
  leyenda: string;
  dataUrl: string;
}

export interface Firmante {
  tipo: "tecnico_principal" | "tecnico_apoyo" | "representante_1" | "representante_2";
  nombre_completo: string;
  cargo: string;
  cedula: string;
  firma_imagen_url: string;
}

export interface Reporte {
  id: string;
  tecnico_id?: string | null;
  numero_secuencial: number | null;
  estado: EstadoReporte;
  cliente_id: string | null;
  area_id: string | null;
  equipo_id: string | null;
  fecha_ejecucion: string;
  servicio_por: ServicioTipo;
  tipo_servicio: ContratoTipo;
  ciudad: string;
  responsable_equipo: string;
  equipo_descripcion: string;
  equipo_catalogo_id?: string | null;
  equipo_es_personalizado?: boolean;
  equipo_marca: string;
  equipo_modelo: string;
  equipo_serie: string;
  equipo_activo_fijo: string;
  periodicidad_meses: number;
  voltajes: Voltaje[];
  actividades: ActividadChecklist[];
  seccion3_aplica: boolean;
  seccion3: Seccion3Respuesta[];
  pruebas: PruebaMetrologia[];
  repuestos: Repuesto[];
  estado_final: EstadoEquipo | null;
  trabajo_realizado: string;
  recomendaciones: string;
  herramientas: Herramienta[];
  fotografias: Fotografia[];
  firmantes: Firmante[];
  creado_en: string;
  actualizado_en: string;
  sincronizado_en?: string | null;
}

export function nuevoReporte(id: string): Reporte {
  const now = new Date().toISOString();
  return {
    id,
    numero_secuencial: null,
    estado: "BORRADOR",
    cliente_id: null,
    area_id: null,
    equipo_id: null,
    fecha_ejecucion: now.slice(0, 10),
    servicio_por: "MP",
    tipo_servicio: "Contrato",
    ciudad: "",
    responsable_equipo: "",
    equipo_descripcion: "",
    equipo_marca: "",
    equipo_modelo: "",
    equipo_serie: "",
    equipo_activo_fijo: "",
    periodicidad_meses: 6,
    voltajes: [
      { tipo: "fase_neutro", valor: "", observacion: "" },
      { tipo: "fase_tierra", valor: "", observacion: "" },
      { tipo: "neutro_tierra", valor: "", observacion: "" },
    ],
    actividades: CHECKLIST_ITEMS.map((i) => ({
      numero_actividad: i.n,
      resultado: null,
      observacion: "",
    })),
    pruebas: [],
    repuestos: [],
    seccion3_aplica: false,
    seccion3: SECCION3_ITEMS.map((i) => ({
      numero_actividad: i.n,
      respuesta: null,
      detalle: "",
    })),
    estado_final: null,
    trabajo_realizado: "",
    recomendaciones: "",
    herramientas: [],
    fotografias: [],
    firmantes: [],
    creado_en: now,
    actualizado_en: now,
  };
}

export type NivelAlerta = "VENCIDO" | "CRITICO" | "PROXIMO" | "AL_DIA";

export const ALERTA_META: Record<NivelAlerta, { label: string; clase: string }> = {
  VENCIDO: { label: "VENCIDO", clase: "bg-destructive text-destructive-foreground" },
  CRITICO: { label: "CRÍTICO", clase: "bg-orange-500 text-white" },
  PROXIMO: { label: "PRÓXIMO", clase: "bg-warning text-warning-foreground" },
  AL_DIA: { label: "AL DÍA", clase: "bg-success text-success-foreground" },
};

export function diasRestantes(fechaISO: string): number {
  const hoy = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00").getTime();
  const f = new Date(fechaISO + "T00:00:00").getTime();
  return Math.round((f - hoy) / 86400000);
}

export function nivelAlerta(fechaISO: string | null | undefined): NivelAlerta | null {
  if (!fechaISO) return null;
  const d = diasRestantes(fechaISO);
  if (d < 0) return "VENCIDO";
  if (d <= 15) return "CRITICO";
  if (d <= 30) return "PROXIMO";
  return "AL_DIA";
}

export function addMonths(iso: string, months: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}
