import { jsPDF } from "jspdf";
import { addMonths, ESTADOS_FINALES, type Area, type Cliente, type Equipo, type Reporte } from "./types";

const M = 10;

type Col = { key: string; label: string; w: number };

function membrete(doc: jsPDF, titulo: string, cliente: Cliente) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(0, 87, 184);
  doc.rect(0, 0, W, 24, "F");
  doc.setFillColor(0, 166, 166);
  doc.rect(M, 5, 14, 14, "F");
  doc.setTextColor(255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("TB", M + 4.2, 14);
  doc.setFontSize(14);
  doc.text("TÍO BIOMÉDICO", M + 18, 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Mantenimiento e ingeniería de equipos biomédicos · info@tiobiomedico.com", M + 18, 16);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(titulo, W - M, 11, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(`Emitido: ${new Date().toISOString().slice(0, 10)}`, W - M, 16, { align: "right" });
  doc.setTextColor(26, 54, 93);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Establecimiento: ${cliente.razon_social}`, M, 31);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(95, 108, 123);
  doc.text(
    [cliente.ruc_cedula && `RUC/CI: ${cliente.ruc_cedula}`, cliente.ciudad, cliente.direccion]
      .filter(Boolean)
      .join("  ·  "),
    M,
    36,
  );
  doc.setTextColor(30);
  return 42;
}

function encabezadoTabla(doc: jsPDF, cols: Col[], y: number) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(26, 54, 93);
  doc.rect(M, y, W - M * 2, 10, "F");
  doc.setTextColor(255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  let x = M;
  cols.forEach((c) => {
    doc.text(doc.splitTextToSize(c.label, c.w - 2), x + 1.5, y + 3.8);
    x += c.w;
  });
  doc.setTextColor(30);
  doc.setFont("helvetica", "normal");
  return y + 10;
}

function fila(doc: jsPDF, cols: Col[], row: Record<string, string>, y: number, alt: boolean) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFontSize(7);
  const lineas = cols.map((c) => doc.splitTextToSize(row[c.key] ?? "-", c.w - 3) as string[]);
  const h = Math.max(6, Math.max(...lineas.map((l) => l.length)) * 3.4 + 2.6);
  if (alt) {
    doc.setFillColor(244, 247, 250);
    doc.rect(M, y, W - M * 2, h, "F");
  }
  doc.setDrawColor(217, 226, 236);
  doc.line(M, y + h, W - M, y + h);
  let x = M;
  cols.forEach((c, i) => {
    doc.text(lineas[i]!, x + 1.5, y + 4);
    x += c.w;
  });
  return y + h;
}

function firmas(doc: jsPDF, y: number) {
  const W = doc.internal.pageSize.getWidth();
  const anchoTotal = W - M * 2;
  const w = (anchoTotal - 20) / 2;
  if (y > doc.internal.pageSize.getHeight() - 45) {
    doc.addPage();
    y = 30;
  } else {
    y += 18;
  }
  [
    { t: "Técnico Responsable", e: "Tío Biomédico" },
    { t: "Responsable de Equipos", e: "Establecimiento" },
  ].forEach((f, i) => {
    const x = M + i * (w + 20);
    doc.setDrawColor(95, 108, 123);
    doc.line(x, y, x + w, y);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text(f.t, x, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(95, 108, 123);
    doc.setFontSize(7);
    doc.text(f.e, x, y + 9);
    doc.text("Nombre: ______________________   C.I.: ____________", x, y + 14);
    doc.setTextColor(30);
  });
}

function tabla(doc: jsPDF, cols: Col[], rows: Record<string, string>[], y: number) {
  const H = doc.internal.pageSize.getHeight();
  y = encabezadoTabla(doc, cols, y);
  rows.forEach((r, i) => {
    if (y > H - 30) {
      doc.addPage();
      y = encabezadoTabla(doc, cols, 15);
    }
    y = fila(doc, cols, r, y, i % 2 === 1);
  });
  if (rows.length === 0) {
    doc.setFontSize(8);
    doc.text("Sin equipos registrados para este establecimiento.", M + 2, y + 5);
    y += 8;
  }
  return y;
}

const estadoLabel = (e: Equipo) => ESTADOS_FINALES.find((x) => x.value === e.estado_actual)?.label ?? "-";

const proximo = (e: Equipo) =>
  e.fecha_proximo_mantenimiento ??
  (e.fecha_ultimo_mantenimiento ? addMonths(e.fecha_ultimo_mantenimiento, e.periodicidad_sugerida_meses) : null);

export function generarPDFInventario(cliente: Cliente, equipos: Equipo[], areas: Area[]) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  let y = membrete(doc, "INVENTARIO DE EQUIPOS MÉDICOS", cliente);
  const cols: Col[] = [
    { key: "i", label: "Ítem", w: 12 },
    { key: "desc", label: "Descripción del equipo", w: 60 },
    { key: "marca", label: "Marca", w: 32 },
    { key: "modelo", label: "Modelo", w: 32 },
    { key: "serie", label: "Nº de serie", w: 34 },
    { key: "activo", label: "Código bien / activo", w: 34 },
    { key: "ubi", label: "Asignado a / Ubicación", w: 42 },
    { key: "estado", label: "Estado actual", w: 31 },
  ];
  const rows = equipos.map((e, i) => ({
    i: String(i + 1),
    desc: e.descripcion,
    marca: e.marca || "-",
    modelo: e.modelo || "-",
    serie: e.serie || "N/A",
    activo: e.activo_fijo || "-",
    ubi: areas.find((a) => a.id === e.area_id)?.nombre ?? "-",
    estado: estadoLabel(e),
  }));
  y = tabla(doc, cols, rows, y);
  firmas(doc, y);
  doc.save(`INVENTARIO DE EQUIPOS MÉDICOS - ${cliente.razon_social}.pdf`);
}

export function generarPDFCronograma(cliente: Cliente, equipos: Equipo[], reportes: Reporte[] = []) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  let y = membrete(doc, "PLAN DE MANTENIMIENTO DE EQUIPOS MÉDICOS", cliente);
  const cols: Col[] = [
    { key: "i", label: "Ítem", w: 11 },
    { key: "desc", label: "Nombre del equipo", w: 43 },
    { key: "estado", label: "Estado", w: 24 },
    { key: "marca", label: "Marca", w: 24 },
    { key: "modelo", label: "Modelo", w: 24 },
    { key: "serie", label: "Serie", w: 26 },
    { key: "activo", label: "Código bien", w: 26 },
    { key: "actual", label: "Mtto. actual", w: 24 },
    { key: "prox", label: "Próximo mtto.", w: 28 },
    { key: "cant", label: "Cant.", w: 11 },
    { key: "mp", label: "Mtto. prev.", w: 18 },
    { key: "mc", label: "Mtto. corr.", w: 18 },
  ];

  /** Último reporte ejecutado para el equipo (por id, serie o descripción). */
  const ultimoReporte = (e: Equipo) =>
    reportes
      .filter(
        (r) =>
          r.equipo_id === e.id ||
          (!!e.serie && e.serie !== "N/A" && r.equipo_serie === e.serie) ||
          (!!e.descripcion && r.equipo_descripcion === e.descripcion),
      )
      .sort((a, b) => b.fecha_ejecucion.localeCompare(a.fecha_ejecucion))[0];

  const rows = equipos.map((e, i) => {
    const rep = ultimoReporte(e);
    const meses = rep?.periodicidad_meses || e.periodicidad_sugerida_meses;
    const actual = rep?.fecha_ejecucion ?? e.fecha_ultimo_mantenimiento ?? null;
    const prox = actual ? addMonths(actual, meses) : proximo(e);
    return {
      i: String(i + 1),
      desc: e.descripcion,
      estado: estadoLabel(e),
      marca: e.marca || "-",
      modelo: e.modelo || "-",
      serie: e.serie || "N/A",
      activo: e.activo_fijo || "-",
      actual: actual ?? "-",
      prox: `${prox ?? "-"} (${meses}m)`,
      cant: "1",
      mp: rep?.servicio_por === "MC" ? "[   ]" : "[ X ]",
      mc: rep?.servicio_por === "MC" ? "[ X ]" : "[   ]",
    };
  });
  y = tabla(doc, cols, rows, y);
  firmas(doc, y);
  doc.save(`PLAN DE MANTENIMIENTO DE EQUIPOS MÉDICOS - ${cliente.razon_social}.pdf`);
}
