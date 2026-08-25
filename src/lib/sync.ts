import { supabase } from "@/integrations/supabase/client";
import { dbAreas, dbCatalogo, dbClientes, dbEquipos, dbEstablecimientos, dbReportes } from "./db";
import type { Reporte } from "./types";

export async function pullCatalogos() {
  const [c, a, e, cat, est] = await Promise.all([
    supabase.from("clientes").select("*").limit(1000),
    supabase.from("areas").select("*").limit(1000),
    supabase.from("equipos").select("*").limit(1000),
    supabase.from("catalogo_equipos").select("*").limit(1000),
    supabase.from("catalogo_establecimientos").select("*").limit(1000),
  ]);
  for (const row of cat.data ?? [])
    await dbCatalogo.save({ id: row.id, categoria: row.categoria, nombre: row.nombre });
  for (const row of est.data ?? [])
    await dbEstablecimientos.save({ id: row.id, nombre: row.nombre, ubicacion_ciudad: row.ubicacion_ciudad });
  for (const row of c.data ?? [])
    await dbClientes.save({
      id: row.id,
      razon_social: row.razon_social,
      ruc_cedula: row.ruc_cedula,
      contacto_nombre: row.contacto_nombre ?? "",
      contacto_telefono: row.contacto_telefono ?? "",
      email: row.email ?? "",
      direccion: row.direccion ?? "",
      ciudad: row.ciudad ?? "",
    });
  for (const row of a.data ?? [])
    await dbAreas.save({ id: row.id, cliente_id: row.cliente_id ?? "", nombre: row.nombre });
  for (const row of e.data ?? [])
    await dbEquipos.save({
      id: row.id,
      cliente_id: row.cliente_id ?? "",
      area_id: row.area_id ?? "",
      descripcion: row.descripcion,
      marca: row.marca ?? "",
      modelo: row.modelo ?? "",
      serie: row.serie ?? "",
      activo_fijo: row.activo_fijo ?? "",
      periodicidad_sugerida_meses: row.periodicidad_sugerida_meses ?? 6,
      fecha_ultimo_mantenimiento: row.fecha_ultimo_mantenimiento,
      fecha_proximo_mantenimiento: row.fecha_proximo_mantenimiento,
      estado_actual: (row.estado_actual ?? "OPERATIVO") as never,
      catalogo_equipo_id: row.catalogo_equipo_id,
      es_personalizado: row.es_personalizado ?? false,
    });
}

async function pushCatalogos() {
  for (const c of (await dbClientes.all()).filter((x) => x._dirty)) {
    const { error } = await supabase.from("clientes").insert({
      id: c.id,
      razon_social: c.razon_social,
      ruc_cedula: c.ruc_cedula,
      contacto_nombre: c.contacto_nombre || null,
      contacto_telefono: c.contacto_telefono || null,
      email: c.email || null,
      direccion: c.direccion || null,
      ciudad: c.ciudad || null,
      origen: "campo",
    });
    if (!error) await dbClientes.save({ ...c, _dirty: false });
  }
  for (const a of (await dbAreas.all()).filter((x) => x._dirty)) {
    const { error } = await supabase
      .from("areas")
      .insert({ id: a.id, cliente_id: a.cliente_id, nombre: a.nombre, origen: "campo" });
    if (!error) await dbAreas.save({ ...a, _dirty: false });
  }
  for (const e of (await dbEquipos.all()).filter((x) => x._dirty)) {
    const { error } = await supabase.from("equipos").insert({
      id: e.id,
      cliente_id: e.cliente_id,
      area_id: e.area_id,
      descripcion: e.descripcion,
      marca: e.marca || null,
      modelo: e.modelo || null,
      serie: e.serie || "N/A",
      activo_fijo: e.activo_fijo || null,
      periodicidad_sugerida_meses: e.periodicidad_sugerida_meses,
      fecha_ultimo_mantenimiento: e.fecha_ultimo_mantenimiento ?? null,
      fecha_proximo_mantenimiento: e.fecha_proximo_mantenimiento ?? null,
      estado_actual: e.estado_actual,
      catalogo_equipo_id: e.catalogo_equipo_id ?? null,
      es_personalizado: e.es_personalizado ?? false,
      origen: "campo",
    });
    if (!error) await dbEquipos.save({ ...e, _dirty: false });
  }
}

async function pushReporte(r: Reporte) {
  const { error } = await supabase.from("reportes").insert({
    id: r.id,
    id_local_uuid: r.id,
    cliente_id: r.cliente_id,
    area_id: r.area_id,
    equipo_id: r.equipo_id,
    fecha_ejecucion: r.fecha_ejecucion,
    servicio_por: r.servicio_por,
    tipo_servicio: r.tipo_servicio,
    ciudad: r.ciudad || null,
    responsable_equipo: r.responsable_equipo || null,
    equipo_marca: r.equipo_marca || null,
    equipo_modelo: r.equipo_modelo || null,
    equipo_serie: r.equipo_serie || null,
    equipo_activo_fijo: r.equipo_activo_fijo || null,
    periodicidad_meses: r.periodicidad_meses,
    trabajo_realizado: r.trabajo_realizado || null,
    estado_final: r.estado_final,
    seccion3_aplica: r.seccion3_aplica,
    tecnico_principal_id: r.tecnico_id ?? null,
    estado: "SINCRONIZADO",
  });
  if (error && !error.message.includes("duplicate")) throw error;

  await supabase.from("voltajes").insert(
    r.voltajes.map((v) => ({
      reporte_id: r.id,
      tipo: v.tipo,
      valor: v.valor || null,
      observacion: v.observacion || null,
    })),
  );
  await supabase.from("actividades_checklist").insert(
    r.actividades
      .filter((a) => a.resultado)
      .map((a) => ({
        reporte_id: r.id,
        numero_actividad: a.numero_actividad,
        resultado: a.resultado!,
        observacion: a.observacion || null,
      })),
  );
  if (r.seccion3_aplica) {
    const rows = r.seccion3
      .filter((s) => s.respuesta)
      .map((s) => ({
        reporte_id: r.id,
        numero_actividad: s.numero_actividad,
        respuesta: s.respuesta!,
        detalle: s.detalle ? { texto: s.detalle } : null,
      }));
    if (rows.length) await supabase.from("seccion3_respuestas").insert(rows);
  }
  if (r.pruebas?.length)
    await supabase.from("pruebas_metrologia").insert(
      r.pruebas.map((p, i) => ({
        reporte_id: r.id,
        nro_prueba: p.nro_prueba || i + 1,
        parametro_medido: p.parametro_medido,
        magnitud_parametro: p.magnitud_parametro,
        valor_configurado: p.valor_configurado,
        valor_medido: p.valor_medido,
        observaciones: p.observaciones || null,
      })),
    );
  if (r.repuestos?.length)
    await supabase.from("repuestos_requeridos").insert(
      r.repuestos.map((p) => ({
        reporte_id: r.id,
        cantidad: p.cantidad || 1,
        numero_parte: p.numero_parte || null,
        descripcion: p.descripcion,
        observaciones: p.observaciones || null,
      })),
    );
  if (r.herramientas.length)
    await supabase.from("herramientas_utilizadas").insert(
      r.herramientas.map((h) => ({
        reporte_id: r.id,
        nombre: h.nombre,
        marca: h.marca || null,
        modelo: h.modelo || null,
        serie: h.serie || null,
        observacion: h.observacion || null,
      })),
    );
  if (r.fotografias.length)
    await supabase.from("fotografias").insert(
      r.fotografias.map((f, i) => ({
        reporte_id: r.id,
        orden: i + 1,
        leyenda: f.leyenda,
        archivo_url: f.dataUrl,
        tomada_offline: true,
      })),
    );
  if (r.firmantes.length)
    await supabase.from("firmantes").insert(
      r.firmantes.map((f) => ({
        reporte_id: r.id,
        tipo: f.tipo,
        nombre_completo: f.nombre_completo,
        cargo: f.cargo,
        cedula: f.cedula || null,
        firma_imagen_url: f.firma_imagen_url,
      })),
    );

  const { data: numero } = await supabase.rpc("asignar_numero_reporte", { p_reporte_id: r.id });
  await dbReportes.save({
    ...r,
    estado: "SINCRONIZADO",
    numero_secuencial: (numero as number) ?? r.numero_secuencial,
    sincronizado_en: new Date().toISOString(),
  });

  if (r.equipo_id) {
    const eq = await dbEquipos.get(r.equipo_id);
    if (eq) {
      await supabase
        .from("equipos")
        .update({
          fecha_ultimo_mantenimiento: eq.fecha_ultimo_mantenimiento ?? null,
          fecha_proximo_mantenimiento: eq.fecha_proximo_mantenimiento ?? null,
          estado_actual: eq.estado_actual,
          periodicidad_sugerida_meses: eq.periodicidad_sugerida_meses,
        })
        .eq("id", eq.id);
    }
  }
}

let running = false;

export async function sincronizar(): Promise<{ ok: number; fail: number }> {
  if (running || typeof navigator === "undefined" || !navigator.onLine) return { ok: 0, fail: 0 };
  running = true;
  let ok = 0;
  let fail = 0;
  try {
    await pushCatalogos();
    const pendientes = (await dbReportes.all()).filter((r) => r.estado === "PENDIENTE_SYNC");
    for (const r of pendientes) {
      try {
        await pushReporte(r);
        ok++;
      } catch (e) {
        console.error("Error sincronizando reporte", r.id, e);
        fail++;
      }
    }
    await pullCatalogos().catch(() => undefined);
  } finally {
    running = false;
  }
  return { ok, fail };
}
