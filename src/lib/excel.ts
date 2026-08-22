import * as XLSX from "xlsx";
import { ESTADOS_FINALES, type Cliente, type Reporte } from "./types";

export type FiltroExport = {
  desde?: string;
  hasta?: string;
  clienteId?: string;
};

const estadoLabel = (v: Reporte["estado_final"]) =>
  ESTADOS_FINALES.find((e) => e.value === v)?.label ?? "Sin definir";

export function filtrarReportes(reportes: Reporte[], f: FiltroExport): Reporte[] {
  return reportes
    .filter((r) => (f.desde ? r.fecha_ejecucion >= f.desde : true))
    .filter((r) => (f.hasta ? r.fecha_ejecucion <= f.hasta : true))
    .filter((r) => (f.clienteId ? r.cliente_id === f.clienteId : true))
    .sort((a, b) => a.fecha_ejecucion.localeCompare(b.fecha_ejecucion));
}

export function filasTrabajos(reportes: Reporte[], clientes: Cliente[], tecnicoFallback: string) {
  return reportes.map((r) => ({
    "Fecha de Ejecución": r.fecha_ejecucion,
    "Cliente / Establecimiento": clientes.find((c) => c.id === r.cliente_id)?.razon_social ?? "Sin cliente",
    Ciudad: r.ciudad || "-",
    "Nombre del Equipo": r.equipo_descripcion || "-",
    Marca: r.equipo_marca || "-",
    Modelo: r.equipo_modelo || "-",
    "Número de Serie": r.equipo_serie || "N/A",
    "Código de Activo Fijo": r.equipo_activo_fijo || "-",
    "Tipo de Servicio": r.servicio_por,
    "Estado Final": estadoLabel(r.estado_final),
    "Técnico Responsable":
      r.firmantes.find((f) => f.tipo === "tecnico_principal")?.nombre_completo || tecnicoFallback || "-",
  }));
}

/** Genera y descarga el archivo 100% en el cliente (sin red). */
export function exportarTrabajos(
  reportes: Reporte[],
  clientes: Cliente[],
  tecnicoFallback: string,
  formato: "xlsx" | "csv" = "xlsx",
) {
  const filas = filasTrabajos(reportes, clientes, tecnicoFallback);
  const hoja = XLSX.utils.json_to_sheet(filas);
  hoja["!cols"] = [16, 34, 16, 34, 18, 18, 20, 20, 14, 26, 28].map((wch) => ({ wch }));
  const nombre = `Trabajos_TioBiomedico_${new Date().toISOString().slice(0, 10)}.${formato}`;

  if (formato === "csv") {
    const csv = XLSX.utils.sheet_to_csv(hoja);
    descargar(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }), nombre);
    return filas.length;
  }

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "Trabajos");
  const buf = XLSX.write(libro, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  descargar(
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    nombre,
  );
  return filas.length;
}

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
