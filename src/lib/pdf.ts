import { jsPDF } from "jspdf";
import { CHECKLIST_ITEMS, ESTADOS_FINALES, SECCION3_ITEMS, SERVICIOS, type Reporte } from "./types";

const M = 14;


function pascal(s: string) {
  return (s || "Equipo")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("")
    .slice(0, 40);
}

export function numeroReporte(r: Reporte) {
  return String(r.numero_secuencial ?? 0).padStart(3, "0");
}

export function nombreArchivo(r: Reporte) {
  return `Rep_${numeroReporte(r)}_${pascal(r.equipo_descripcion)}.pdf`;
}

export function generarPDF(r: Reporte, ctx: { cliente?: string; area?: string }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  let y = M;

  const nl = (h = 6) => {
    y += h;
    if (y > 275) {
      doc.addPage();
      y = M;
    }
  };
  const title = (t: string) => {
    nl(4);
    doc.setFillColor(26, 54, 93);
    doc.rect(M, y - 4, W - M * 2, 7, "F");
    doc.setTextColor(255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(t, M + 2, y + 1);
    doc.setTextColor(30);
    doc.setFont("helvetica", "normal");
    nl(8);
  };
  const row = (label: string, value: string) => {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, M, y);
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(value || "-", W - M * 2 - 45), M + 45, y);
    nl(5.5);
  };

  doc.setFillColor(0, 87, 184);
  doc.rect(0, 0, W, 22, "F");
  doc.setTextColor(255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("TÍO BIOMÉDICO", M, 10);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Reporte de Mantenimiento de Equipo Biomédico", M, 16);
  doc.setFontSize(11);
  doc.text(`Reporte Nro ${numeroReporte(r)}`, W - M, 12, { align: "right" });
  doc.setTextColor(30);
  y = 30;

  title("1. DATOS GENERALES");
  row("Cliente", ctx.cliente ?? "");
  row("Área", ctx.area ?? "");
  row("Ciudad", r.ciudad);
  row("Responsable del equipo", r.responsable_equipo);
  row("Fecha de ejecución", r.fecha_ejecucion);
  row("Servicio", SERVICIOS.find((s) => s.value === r.servicio_por)?.label ?? r.servicio_por);
  row("Cobertura", r.tipo_servicio);
  row("Equipo", r.equipo_descripcion);
  row("Marca / Modelo", `${r.equipo_marca} / ${r.equipo_modelo}`);
  row("Serie / Activo fijo", `${r.equipo_serie} / ${r.equipo_activo_fijo}`);
  row("Periodicidad", `${r.periodicidad_meses} meses`);

  title("2. MEDICIÓN DE VOLTAJES");
  const nombres: Record<string, string> = {
    fase_neutro: "Fase - Neutro",
    fase_tierra: "Fase - Tierra",
    neutro_tierra: "Neutro - Tierra",
  };
  r.voltajes.forEach((v) => row(nombres[v.tipo]!, `${v.valor || "-"}  ${v.observacion ? "| " + v.observacion : ""}`));

  title("3. REVISIÓN GENERAL");
  doc.setFontSize(9);
  r.actividades.forEach((a) => {
    const txt = CHECKLIST_ITEMS.find((i) => i.n === a.numero_actividad)?.texto ?? "";
    doc.text(`${a.numero_actividad}. ${txt}`, M, y);
    doc.setFont("helvetica", "bold");
    doc.text(a.resultado ?? "-", W - M, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    nl(5);
    if (a.observacion) {
      doc.setTextColor(95, 108, 123);
      doc.text(doc.splitTextToSize(`Obs: ${a.observacion}`, W - M * 2 - 6), M + 6, y);
      doc.setTextColor(30);
      nl(5);
    }
  });

  if (r.seccion3_aplica) {
    title("4. SOFTWARE Y ACCESORIOS");
    r.seccion3.forEach((s) => {
      const txt = SECCION3_ITEMS.find((i) => i.n === s.numero_actividad)?.texto ?? "";
      doc.setFontSize(9);
      doc.text(`${s.numero_actividad}. ${txt}`, M, y);
      doc.setFont("helvetica", "bold");
      doc.text(s.respuesta ?? "-", W - M, y, { align: "right" });
      doc.setFont("helvetica", "normal");
      nl(5);
      if (s.detalle) {
        doc.text(doc.splitTextToSize(`Detalle: ${s.detalle}`, W - M * 2 - 6), M + 6, y);
        nl(5);
      }
    });
  }

  const tabla = (cols: { t: string; w: number }[], filas: string[][]) => {
    const alto = 7;
    const dibujarCabecera = () => {
      let cx = M;
      doc.setFillColor(217, 226, 236);
      doc.rect(M, y - 4, W - M * 2, alto, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      cols.forEach((c) => {
        doc.text(c.t, cx + 1.5, y + 0.5);
        cx += c.w;
      });
      doc.setFont("helvetica", "normal");
      nl(alto);
    };
    dibujarCabecera();
    filas.forEach((f, idx) => {
      if (y > 265) {
        doc.addPage();
        y = M;
        dibujarCabecera();
      }
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(M, y - 4, W - M * 2, alto, "F");
      }
      let cx = M;
      doc.setFontSize(8);
      f.forEach((v, i) => {
        const w = cols[i]!.w;
        doc.text(doc.splitTextToSize(v || "-", w - 3)[0] ?? "-", cx + 1.5, y + 0.5);
        cx += w;
      });
      nl(alto);
    });
  };

  const pruebas = r.pruebas ?? [];
  if (pruebas.length) {
    title("REGISTRO DE PRUEBAS REALIZADAS (METROLOGÍA / CALIBRACIÓN)");
    const u = (W - M * 2) / 16;
    tabla(
      [
        { t: "N°", w: u },
        { t: "Parámetro medido", w: u * 4 },
        { t: "Magnitud", w: u * 2.5 },
        { t: "Configurado", w: u * 2.5 },
        { t: "Medido", w: u * 2.5 },
        { t: "Observaciones", w: u * 3.5 },
      ],
      pruebas.map((p, i) => [
        String(p.nro_prueba || i + 1),
        p.parametro_medido,
        p.magnitud_parametro,
        p.valor_configurado,
        p.valor_medido,
        p.observaciones,
      ]),
    );
    nl(2);
  }

  title("5. TRABAJO REALIZADO Y ESTADO FINAL");
  row("Estado final", ESTADOS_FINALES.find((e) => e.value === r.estado_final)?.label ?? "-");
  doc.setFontSize(9);
  doc.splitTextToSize(r.trabajo_realizado || "-", W - M * 2).forEach((line: string) => {
    doc.text(line, M, y);
    nl(5);
  });

  title("6. RECOMENDACIONES E INSTRUMENTACIÓN");
  doc.setFontSize(9);
  doc.splitTextToSize(r.recomendaciones || "-", W - M * 2).forEach((line: string) => {
    doc.text(line, M, y);
    nl(5);
  });
  nl(2);
  r.herramientas.forEach((h) => {
    doc.text(`• ${h.nombre} ${h.marca} ${h.modelo} ${h.serie} ${h.observacion}`.trim(), M, y);
    nl(5);
  });

  if (r.fotografias.length) {
    doc.addPage();
    y = M;
    title("7. MEMORIA FOTOGRÁFICA");
    const colW = (W - M * 2 - 6) / 2;
    const MAX_H = 60; // 6 cm
    let x = M;
    let filaAlto = 0;
    r.fotografias.forEach((f, i) => {
      let dw = colW;
      let dh = MAX_H;
      try {
        const props = doc.getImageProperties(f.dataUrl);
        const scale = Math.min(colW / props.width, MAX_H / props.height);
        dw = props.width * scale;
        dh = props.height * scale;
      } catch {
        /* imagen inválida */
      }
      if (y + dh + 12 > 280) {
        doc.addPage();
        y = M;
        x = M;
        filaAlto = 0;
      }
      try {
        doc.addImage(f.dataUrl, "JPEG", x + (colW - dw) / 2, y, dw, dh);
      } catch {
        /* imagen inválida */
      }
      doc.setFontSize(8);
      doc.text(doc.splitTextToSize(`Figura ${i + 1}. ${f.leyenda}`, colW), x, y + dh + 4);
      filaAlto = Math.max(filaAlto, dh);
      if (i % 2 === 0) {
        x = M + colW + 6;
      } else {
        x = M;
        y += filaAlto + 14;
        filaAlto = 0;
      }
    });
    if (filaAlto) y += filaAlto + 14;
  }

  const repuestos = r.repuestos ?? [];
  if (repuestos.length) {
    doc.addPage();
    y = M;
    title("REPUESTOS REQUERIDOS (SPARE PARTS)");
    const u = (W - M * 2) / 16;
    tabla(
      [
        { t: "Cant.", w: u * 1.5 },
        { t: "N° de parte", w: u * 4 },
        { t: "Descripción", w: u * 6 },
        { t: "Observaciones", w: u * 4.5 },
      ],
      repuestos.map((p) => [String(p.cantidad ?? 1), p.numero_parte, p.descripcion, p.observaciones]),
    );
  }

  doc.addPage();
  y = M;
  title("8. FIRMAS");
  let fx = M;
  r.firmantes.forEach((f, i) => {
    if (f.firma_imagen_url) {
      try {
        doc.addImage(f.firma_imagen_url, "PNG", fx, y, 70, 25);
      } catch {
        /* firma inválida */
      }
    }
    doc.line(fx, y + 27, fx + 70, y + 27);
    doc.setFontSize(9);
    doc.text(f.nombre_completo || "-", fx, y + 32);
    doc.setFontSize(8);
    doc.setTextColor(95, 108, 123);
    doc.text(f.cargo || "-", fx, y + 36);
    doc.text(`C.I. ${f.cedula || "-"}`, fx, y + 40);
    doc.setTextColor(30);
    if (i % 2 === 0) fx = M + 90;
    else {
      fx = M;
      y += 50;
    }
  });

  doc.save(nombreArchivo(r));
}
