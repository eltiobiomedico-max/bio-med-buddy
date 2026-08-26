import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FileDown,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { SelectorCatalogo, type SeleccionEquipo } from "@/components/SelectorCatalogo";
import { SelectorEstablecimiento } from "@/components/SelectorEstablecimiento";
import { SignaturePad } from "@/components/SignaturePad";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { dbAreas, dbClientes, dbEquipos, dbReportes, uid } from "@/lib/db";
import { generarPDF } from "@/lib/pdf";
import { sincronizar } from "@/lib/sync";
import {
  addMonths,
  CHECKLIST_ITEMS,
  ESTADOS_FINALES,
  PERIODICIDADES,
  SECCION3_ITEMS,
  SERVICIOS,
  type Area,
  type Cliente,
  type Equipo,
  type Firmante,
  type PruebaMetrologia,
  type Reporte,
  type Repuesto,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reporte/$id")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Reporte de mantenimiento — Tío Biomédico" },
      {
        name: "description",
        content: "Wizard de 9 pasos con guardado automático offline para reportes de mantenimiento biomédico.",
      },
      { property: "og:title", content: "Reporte de mantenimiento — Tío Biomédico" },
      { property: "og:description", content: "Checklist, voltajes, fotografías, firmas y PDF, todo sin conexión." },
    ],
  }),
  component: WizardPage,
});

const PASOS = [
  "Datos generales",
  "Voltajes",
  "Revisión general",
  "Software y accesorios",
  "Registro de pruebas realizadas",
  "Trabajo realizado",
  "Recomendaciones",
  "Memoria fotográfica",
  "Repuestos requeridos",
  "Firmas",
  "Revisión y PDF",
];
const ULTIMO = PASOS.length - 1;

async function comprimir(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1200;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.6);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="border-border shadow-[var(--shadow-card)]">
      <CardContent className="space-y-4 p-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-deep">{title}</h2>
        {children}
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function WizardPage() {
  const { id } = useParams({ from: "/reporte/$id" });
  const navigate = useNavigate();
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [paso, setPaso] = useState(0);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recargar = useCallback(async () => {
    setClientes(await dbClientes.all());
    setAreas(await dbAreas.all());
    setEquipos(await dbEquipos.all());
  }, []);

  useEffect(() => {
    dbReportes.get(id).then((r) => {
      if (!r) navigate({ to: "/" });
      else setReporte({ ...r, pruebas: r.pruebas ?? [], repuestos: r.repuestos ?? [] });
    });
    recargar();
  }, [id, navigate, recargar]);

  // Guardado automático local (IndexedDB)
  const update = useCallback((patch: Partial<Reporte>) => {
    setReporte((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        dbReportes.save(next);
      }, 400);
      return next;
    });
  }, []);

  if (!reporte) return <AppShell>Cargando…</AppShell>;
  const r = reporte;

  const areasCliente = areas.filter((a) => a.cliente_id === r.cliente_id);
  const equiposArea = equipos.filter((e) => e.area_id === r.area_id);

  const guardarYSalir = async () => {
    await dbReportes.save(r);
    toast.success("Borrador guardado localmente");
    navigate({ to: "/" });
  };

  const finalizar = async () => {
    const faltantes: string[] = [];
    if (!r.cliente_id) faltantes.push("Cliente");
    if (!r.area_id) faltantes.push("Área");
    if (!r.equipo_descripcion) faltantes.push("Equipo");
    if (!r.ciudad) faltantes.push("Ciudad");
    if (!r.responsable_equipo) faltantes.push("Responsable del equipo");
    if (r.actividades.some((a) => !a.resultado)) faltantes.push("Checklist 4-21 completo");
    if (!r.estado_final) faltantes.push("Estado final");
    if (!r.trabajo_realizado) faltantes.push("Trabajo realizado");
    if (r.fotografias.length < 4) faltantes.push("Mínimo 4 fotografías");
    if (r.fotografias.some((f) => !f.leyenda)) faltantes.push("Leyenda en todas las fotos");
    for (const req of [
      { tipo: "tecnico_principal", label: "Técnico 1" },
      { tipo: "representante_1", label: "Representante del establecimiento 1" },
    ] as const) {
      const f = r.firmantes.find((x) => x.tipo === req.tipo);
      if (!f || !f.nombre_completo || !f.cargo || !f.cedula || !f.firma_imagen_url)
        faltantes.push(`${req.label}: nombre, cargo, cédula y firma`);
    }
    if (faltantes.length) {
      toast.error(`Faltan campos obligatorios: ${faltantes.join(", ")}`);
      return;
    }

    const todos = await dbReportes.all();
    const maxNum = todos.reduce((m, x) => Math.max(m, x.numero_secuencial ?? 0), 0);
    const numero = r.numero_secuencial ?? maxNum + 1;
    const finalR: Reporte = { ...r, estado: "PENDIENTE_SYNC", numero_secuencial: numero };
    await dbReportes.save(finalR);
    setReporte(finalR);

    if (r.equipo_id) {
      const eq = await dbEquipos.get(r.equipo_id);
      if (eq)
        await dbEquipos.save({
          ...eq,
          marca: r.equipo_marca,
          modelo: r.equipo_modelo,
          serie: r.equipo_serie,
          activo_fijo: r.equipo_activo_fijo,
          periodicidad_sugerida_meses: r.periodicidad_meses,
          fecha_ultimo_mantenimiento: r.fecha_ejecucion,
          fecha_proximo_mantenimiento: addMonths(r.fecha_ejecucion, r.periodicidad_meses),
          estado_actual: r.estado_final ?? eq.estado_actual,
          _dirty: eq._dirty ?? false,
        });
    }

    generarPDF(finalR, {
      cliente: clientes.find((c) => c.id === r.cliente_id)?.razon_social ?? "",
      area: areas.find((a) => a.id === r.area_id)?.nombre ?? "",
    });
    toast.success("Reporte finalizado. PDF generado.");
    sincronizar().then((res) => res.ok && toast.success("Reporte sincronizado con el servidor"));
  };

  return (
    <AppShell>
      <div className="mb-4 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/" })} aria-label="Volver">
          <ArrowLeft className="size-5" />
        </Button>
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Paso {paso + 1} de {PASOS.length}
          </p>
          <h1 className="text-lg font-bold text-deep">{PASOS[paso]}</h1>
        </div>
        <Button variant="outline" size="sm" onClick={guardarYSalir}>
          <Save className="mr-1 size-4" /> Guardar
        </Button>
      </div>

      <div className="mb-5 flex gap-1">
        {PASOS.map((p, i) => (
          <button
            key={p}
            onClick={() => setPaso(i)}
            aria-label={p}
            className={cn(
              "h-1.5 flex-1 rounded-full transition",
              i < paso ? "bg-accent" : i === paso ? "bg-primary" : "bg-border",
            )}
          />
        ))}
      </div>

      {paso === 0 && (
        <Paso1
          r={r}
          update={update}
          clientes={clientes}
          areasCliente={areasCliente}
          equiposArea={equiposArea}
          recargar={recargar}
        />
      )}
      {paso === 1 && <Paso2 r={r} update={update} />}
      {paso === 2 && <Paso3 r={r} update={update} />}
      {paso === 3 && <Paso4 r={r} update={update} />}
      {paso === 4 && <PasoPruebas r={r} update={update} />}
      {paso === 5 && <Paso5 r={r} update={update} />}
      {paso === 6 && <Paso6 r={r} update={update} />}
      {paso === 7 && <Paso7 r={r} update={update} />}
      {paso === 8 && <PasoRepuestos r={r} update={update} />}
      {paso === 9 && <Paso8 r={r} update={update} />}
      {paso === ULTIMO && <Paso9 r={r} clientes={clientes} areas={areas} onFinalizar={finalizar} />}

      <div className="mt-5 flex gap-2">
        <Button variant="outline" className="flex-1" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>
          <ArrowLeft className="mr-1 size-4" /> Anterior
        </Button>
        <Button className="flex-1" disabled={paso === ULTIMO} onClick={() => setPaso(paso + 1)}>
          Siguiente <ArrowRight className="ml-1 size-4" />
        </Button>
      </div>
    </AppShell>
  );
}

type P = { r: Reporte; update: (p: Partial<Reporte>) => void };

type NuevoForm = { a: string; b: string };

function InlineNuevo({
  l1,
  l2,
  form,
  setForm,
  onCrear,
  onCancelar,
}: {
  l1: string;
  l2: string;
  form: NuevoForm;
  setForm: React.Dispatch<React.SetStateAction<NuevoForm>>;
  onCrear: () => void;
  onCancelar: () => void;
}) {
  return (
    <div className="mt-2 space-y-2 rounded-lg border border-primary/40 bg-secondary/60 p-3">
      <Input
        autoFocus
        placeholder={l1}
        value={form.a}
        onChange={(e) => setForm((f) => ({ ...f, a: e.target.value }))}
      />
      {l2 && (
        <Input placeholder={l2} value={form.b} onChange={(e) => setForm((f) => ({ ...f, b: e.target.value }))} />
      )}
      <div className="flex gap-2">
        <Button size="sm" onClick={onCrear}>
          <Check className="mr-1 size-4" /> Guardar
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function Paso1({
  r,
  update,
  clientes,
  areasCliente,
  equiposArea,
  recargar,
}: P & {
  clientes: Cliente[];
  areasCliente: Area[];
  equiposArea: Equipo[];
  recargar: () => Promise<void>;
}) {
  const [nuevo, setNuevo] = useState<"cliente" | "area" | "equipo" | null>(null);
  const [form, setForm] = useState({ a: "", b: "" });
  const [catSel, setCatSel] = useState<SeleccionEquipo>({
    nombre: "",
    catalogo_equipo_id: null,
    es_personalizado: false,
  });

  const crear = async () => {
    if (nuevo === "cliente") {
      if (!form.a) { toast.error("Razón social requerida"); return; }
      const c: Cliente = { id: uid(), razon_social: form.a, ruc_cedula: form.b || "N/A", _dirty: true };
      await dbClientes.save(c);
      update({ cliente_id: c.id, area_id: null, equipo_id: null });
    }
    if (nuevo === "area") {
      if (!r.cliente_id) { toast.error("Selecciona un cliente primero"); return; }
      const a: Area = { id: uid(), cliente_id: r.cliente_id, nombre: form.a, _dirty: true };
      await dbAreas.save(a);
      update({ area_id: a.id, equipo_id: null });
    }
    if (nuevo === "equipo") {
      if (!r.area_id || !r.cliente_id) { toast.error("Selecciona cliente y área primero"); return; }
      if (!catSel.nombre.trim()) { toast.error("Selecciona un equipo del catálogo o escribe el personalizado"); return; }
      const e: Equipo = {
        id: uid(),
        cliente_id: r.cliente_id,
        area_id: r.area_id,
        descripcion: catSel.nombre.trim(),
        catalogo_equipo_id: catSel.catalogo_equipo_id,
        es_personalizado: catSel.es_personalizado,
        marca: form.b,
        serie: "N/A",
        periodicidad_sugerida_meses: r.periodicidad_meses,
        estado_actual: "OPERATIVO",
        _dirty: true,
      };
      await dbEquipos.save(e);
      update({
        equipo_id: e.id,
        equipo_descripcion: e.descripcion,
        equipo_catalogo_id: e.catalogo_equipo_id ?? null,
        equipo_es_personalizado: e.es_personalizado ?? false,
        equipo_marca: e.marca ?? "",
      });
      setCatSel({ nombre: "", catalogo_equipo_id: null, es_personalizado: false });
    }
    setForm({ a: "", b: "" });
    setNuevo(null);
    await recargar();
    toast.success("Registro creado localmente");
  };

  const inline = (tipo: "cliente" | "area" | "equipo", l1: string, l2: string) =>
    nuevo === tipo ? (
      <InlineNuevo l1={l1} l2={l2} form={form} setForm={setForm} onCrear={crear} onCancelar={() => setNuevo(null)} />
    ) : null;


  return (
    <div className="space-y-4">
      <Section title="Cliente, área y equipo">
        <Field label="Establecimiento / Cliente">
          <SelectorEstablecimiento
            clientes={clientes}
            clienteId={r.cliente_id}
            onSeleccionar={(c) =>
              update({
                cliente_id: c.id,
                area_id: null,
                equipo_id: null,
                ciudad: c.ciudad || r.ciudad,
              })
            }
            onCreado={recargar}
          />
        </Field>

        <Field label="Área">
          <Select value={r.area_id ?? ""} onValueChange={(v) => update({ area_id: v, equipo_id: null })}>
            <SelectTrigger>
              <SelectValue placeholder="Buscar área…" />
            </SelectTrigger>
            <SelectContent>
              {areasCliente.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="link" size="sm" className="h-auto p-0 text-primary" onClick={() => setNuevo("area")}>
            <Plus className="mr-1 size-3.5" /> Crear Área
          </Button>
          {inline("area", "Nombre del área", "")}
        </Field>

        <Field label="Equipo">
          <Select
            value={r.equipo_id ?? ""}
            onValueChange={(v) => {
              const e = equiposArea.find((x) => x.id === v);
              update({
                equipo_id: v,
                equipo_descripcion: e?.descripcion ?? "",
                equipo_marca: e?.marca ?? "",
                equipo_modelo: e?.modelo ?? "",
                equipo_serie: e?.serie ?? "",
                equipo_activo_fijo: e?.activo_fijo ?? "",
                equipo_catalogo_id: e?.catalogo_equipo_id ?? null,
                equipo_es_personalizado: e?.es_personalizado ?? false,
                periodicidad_meses: e?.periodicidad_sugerida_meses ?? r.periodicidad_meses,
              });
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Buscar equipo…" />
            </SelectTrigger>
            <SelectContent>
              {equiposArea.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.descripcion}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="link" size="sm" className="h-auto p-0 text-primary" onClick={() => setNuevo("equipo")}>
            <Plus className="mr-1 size-3.5" /> Registrar Equipo
          </Button>
          {nuevo === "equipo" && (
            <div className="mt-2 space-y-2 rounded-lg border border-primary/40 bg-secondary/60 p-3">
              <Label className="text-xs font-semibold text-muted-foreground">Catálogo estándar de equipos</Label>
              <SelectorCatalogo
                value={catSel.nombre}
                catalogoId={catSel.catalogo_equipo_id}
                esPersonalizado={catSel.es_personalizado}
                onChange={setCatSel}
              />
              <Input
                placeholder="Marca"
                value={form.b}
                onChange={(e) => setForm((f) => ({ ...f, b: e.target.value }))}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={crear}>
                  <Check className="mr-1 size-4" /> Guardar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setNuevo(null)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}
        </Field>
      </Section>

      <Section title="Ubicación y contacto">
        <Field label="Ciudad">
          <Input value={r.ciudad} onChange={(e) => update({ ciudad: e.target.value })} placeholder="Ciudad" />
        </Field>
        <Field label="Responsable / Encargado del equipo">
          <Input
            value={r.responsable_equipo}
            onChange={(e) => update({ responsable_equipo: e.target.value })}
            placeholder="Nombre del responsable"
          />
        </Field>
      </Section>

      <Section title="Especificaciones del equipo">
        <Field label="Descripción (catálogo estándar)">
          <SelectorCatalogo
            value={r.equipo_descripcion}
            catalogoId={r.equipo_catalogo_id ?? null}
            esPersonalizado={r.equipo_es_personalizado ?? false}
            onChange={(s) =>
              update({
                equipo_descripcion: s.nombre,
                equipo_catalogo_id: s.catalogo_equipo_id,
                equipo_es_personalizado: s.es_personalizado,
              })
            }
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marca">
            <Input value={r.equipo_marca} onChange={(e) => update({ equipo_marca: e.target.value })} />
          </Field>
          <Field label="Modelo">
            <Input value={r.equipo_modelo} onChange={(e) => update({ equipo_modelo: e.target.value })} />
          </Field>
          <Field label="Número de serie">
            <Input value={r.equipo_serie} onChange={(e) => update({ equipo_serie: e.target.value })} />
          </Field>
          <Field label="Activo fijo">
            <Input value={r.equipo_activo_fijo} onChange={(e) => update({ equipo_activo_fijo: e.target.value })} />
          </Field>
        </div>
      </Section>

      <Section title="Servicio">
        <Field label="Tipo de servicio">
          <Select value={r.servicio_por} onValueChange={(v) => update({ servicio_por: v as Reporte["servicio_por"] })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SERVICIOS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Cobertura">
          <Select
            value={r.tipo_servicio}
            onValueChange={(v) => update({ tipo_servicio: v as Reporte["tipo_servicio"] })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Garantia">Garantía</SelectItem>
              <SelectItem value="Contrato">Contrato</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Periodicidad de próximo mantenimiento">
          <Select
            value={String(r.periodicidad_meses)}
            onValueChange={(v) => update({ periodicidad_meses: Number(v) })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODICIDADES.map((p) => (
                <SelectItem key={p} value={String(p)}>
                  {p} meses
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha de ejecución">
          <Input
            type="date"
            value={r.fecha_ejecucion}
            onChange={(e) => update({ fecha_ejecucion: e.target.value })}
          />
        </Field>
        <p className="text-xs text-muted-foreground">
          Próximo mantenimiento estimado: {addMonths(r.fecha_ejecucion, r.periodicidad_meses)}
        </p>
      </Section>
    </div>
  );
}

function Paso2({ r, update }: P) {
  const nombres: Record<string, string> = {
    fase_neutro: "Fase — Neutro",
    fase_tierra: "Fase — Tierra",
    neutro_tierra: "Neutro — Tierra",
  };
  return (
    <Section title="Medición de voltajes">
      {r.voltajes.map((v, i) => (
        <div key={v.tipo} className="space-y-2 rounded-lg border border-border p-3">
          <p className="text-sm font-semibold text-deep">{nombres[v.tipo]}</p>
          <Input
            placeholder="Valor (V)"
            value={v.valor}
            onChange={(e) => {
              const arr = [...r.voltajes];
              arr[i] = { ...v, valor: e.target.value };
              update({ voltajes: arr });
            }}
          />
          <Input
            placeholder="Observación"
            value={v.observacion}
            onChange={(e) => {
              const arr = [...r.voltajes];
              arr[i] = { ...v, observacion: e.target.value };
              update({ voltajes: arr });
            }}
          />
        </div>
      ))}
    </Section>
  );
}

function Paso3({ r, update }: P) {
  return (
    <Section title="Revisión general (ítems 4 al 21)">
      {r.actividades.map((a, i) => (
        <div key={a.numero_actividad} className="space-y-2 rounded-lg border border-border p-3">
          <p className="text-sm font-medium text-deep">
            <span className="font-bold text-primary">{a.numero_actividad}.</span>{" "}
            {CHECKLIST_ITEMS.find((c) => c.n === a.numero_actividad)?.texto}
          </p>
          <div className="flex gap-2">
            {(["OK", "FALLA", "NA"] as const).map((op) => (
              <Button
                key={op}
                size="sm"
                variant={a.resultado === op ? "default" : "outline"}
                className={cn(
                  "flex-1",
                  a.resultado === op && op === "OK" && "bg-success text-success-foreground hover:bg-success/90",
                  a.resultado === op && op === "FALLA" && "bg-destructive hover:bg-destructive/90",
                  a.resultado === op && op === "NA" && "bg-muted-foreground hover:bg-muted-foreground/90",
                )}
                onClick={() => {
                  const arr = [...r.actividades];
                  arr[i] = { ...a, resultado: a.resultado === op ? null : op };
                  update({ actividades: arr });
                }}
              >
                {op === "NA" ? "N/A" : op}
              </Button>
            ))}
          </div>
          <Input
            placeholder="Observación"
            value={a.observacion}
            onChange={(e) => {
              const arr = [...r.actividades];
              arr[i] = { ...a, observacion: e.target.value };
              update({ actividades: arr });
            }}
          />
        </div>
      ))}
    </Section>
  );
}

function Paso4({ r, update }: P) {
  return (
    <Section title="Sección 3 — Software y accesorios (22 al 27)">
      <div className="flex items-center justify-between rounded-lg border border-border p-3">
        <div>
          <p className="text-sm font-semibold text-deep">Aplica esta sección</p>
          <p className="text-xs text-muted-foreground">Si se desactiva, se omite del reporte y del PDF.</p>
        </div>
        <Switch checked={r.seccion3_aplica} onCheckedChange={(v) => update({ seccion3_aplica: v })} />
      </div>
      {r.seccion3_aplica &&
        r.seccion3.map((s, i) => (
          <div key={s.numero_actividad} className="space-y-2 rounded-lg border border-border p-3">
            <p className="text-sm font-medium text-deep">
              <span className="font-bold text-primary">{s.numero_actividad}.</span>{" "}
              {SECCION3_ITEMS.find((c) => c.n === s.numero_actividad)?.texto}
            </p>
            <div className="flex gap-2">
              {(["SI", "NO", "NA"] as const).map((op) => (
                <Button
                  key={op}
                  size="sm"
                  variant={s.respuesta === op ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => {
                    const arr = [...r.seccion3];
                    arr[i] = { ...s, respuesta: s.respuesta === op ? null : op };
                    update({ seccion3: arr });
                  }}
                >
                  {op === "NA" ? "N/A" : op}
                </Button>
              ))}
            </div>
            {s.respuesta === "SI" && (
              <Textarea
                placeholder="Detalle"
                value={s.detalle}
                onChange={(e) => {
                  const arr = [...r.seccion3];
                  arr[i] = { ...s, detalle: e.target.value };
                  update({ seccion3: arr });
                }}
              />
            )}
          </div>
        ))}
    </Section>
  );
}

function Paso5({ r, update }: P) {
  return (
    <Section title="Trabajo realizado y estado final">
      <Field label="Estado final del equipo">
        <Select
          value={r.estado_final ?? ""}
          onValueChange={(v) => update({ estado_final: v as Reporte["estado_final"] })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecciona el estado final" />
          </SelectTrigger>
          <SelectContent>
            {ESTADOS_FINALES.map((e) => (
              <SelectItem key={e.value} value={e.value}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Descripción del trabajo realizado">
        <Textarea
          rows={10}
          value={r.trabajo_realizado}
          onChange={(e) => update({ trabajo_realizado: e.target.value })}
          placeholder="Describe las actividades ejecutadas, hallazgos y soluciones aplicadas…"
        />
      </Field>
    </Section>
  );
}

function Paso6({ r, update }: P) {
  const add = () =>
    update({
      herramientas: [
        ...r.herramientas,
        { id: uid(), nombre: "", marca: "", modelo: "", serie: "", observacion: "" },
      ],
    });
  return (
    <div className="space-y-4">
      <Section title="Recomendaciones">
        <Textarea
          rows={6}
          value={r.recomendaciones}
          onChange={(e) => update({ recomendaciones: e.target.value })}
          placeholder="Recomendaciones al establecimiento…"
        />
      </Section>
      <Section title="Instrumentación utilizada">
        {r.herramientas.map((h, i) => (
          <div key={h.id} className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground">Herramienta {i + 1}</p>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => update({ herramientas: r.herramientas.filter((x) => x.id !== h.id) })}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
            {(["nombre", "marca", "modelo", "serie", "observacion"] as const).map((k) => (
              <Input
                key={k}
                placeholder={k[0]!.toUpperCase() + k.slice(1)}
                value={h[k]}
                onChange={(e) => {
                  const arr = [...r.herramientas];
                  arr[i] = { ...h, [k]: e.target.value };
                  update({ herramientas: arr });
                }}
              />
            ))}
          </div>
        ))}
        <Button variant="outline" onClick={add} className="w-full">
          <Plus className="mr-1 size-4" /> Agregar instrumento
        </Button>
      </Section>
    </div>
  );
}

function Paso7({ r, update }: P) {
  const inputRef = useRef<HTMLInputElement>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    const espacio = 8 - r.fotografias.length;
    if (espacio <= 0) { toast.error("Máximo 8 fotografías"); return; }
    const nuevas = [];
    for (const f of Array.from(files).slice(0, espacio)) {
      nuevas.push({ id: uid(), orden: 0, leyenda: "", dataUrl: await comprimir(f) });
    }
    update({ fotografias: [...r.fotografias, ...nuevas].map((f, i) => ({ ...f, orden: i + 1 })) });
  };

  const mover = (i: number, delta: number) => {
    const arr = [...r.fotografias];
    const j = i + delta;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
    update({ fotografias: arr.map((f, k) => ({ ...f, orden: k + 1 })) });
  };

  return (
    <Section title={`Memoria fotográfica (${r.fotografias.length}/8 · mínimo 4)`}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        capture="environment"
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
      <Button variant="outline" className="w-full" onClick={() => inputRef.current?.click()}>
        <Camera className="mr-1 size-4" /> Capturar o cargar fotografías
      </Button>
      {r.fotografias.map((f, i) => (
        <div key={f.id} className="space-y-2 rounded-lg border border-border p-3">
          <img src={f.dataUrl} alt={f.leyenda || `Figura ${i + 1}`} className="h-40 w-full rounded-md object-cover" />
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">Figura {i + 1}</span>
            <Button size="icon" variant="ghost" onClick={() => mover(i, -1)} aria-label="Subir">
              <ChevronUp className="size-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => mover(i, 1)} aria-label="Bajar">
              <ChevronDown className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="ml-auto"
              onClick={() =>
                update({
                  fotografias: r.fotografias.filter((x) => x.id !== f.id).map((x, k) => ({ ...x, orden: k + 1 })),
                })
              }
              aria-label="Eliminar"
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
          <Input
            placeholder="Leyenda (obligatoria)"
            value={f.leyenda}
            onChange={(e) => {
              const arr = [...r.fotografias];
              arr[i] = { ...f, leyenda: e.target.value };
              update({ fotografias: arr });
            }}
          />
        </div>
      ))}
    </Section>
  );
}

const FIRMANTES: { tipo: Firmante["tipo"]; label: string; obligatorio: boolean }[] = [
  { tipo: "tecnico_principal", label: "Técnico 1", obligatorio: true },
  { tipo: "tecnico_apoyo", label: "Técnico 2 (opcional)", obligatorio: false },
  { tipo: "representante_1", label: "Representante del establecimiento 1", obligatorio: true },
  { tipo: "representante_2", label: "Representante del establecimiento 2 (opcional)", obligatorio: false },
];

function Paso8({ r, update }: P) {
  const get = (tipo: Firmante["tipo"]): Firmante =>
    r.firmantes.find((f) => f.tipo === tipo) ?? {
      tipo,
      nombre_completo: "",
      cargo: "",
      cedula: "",
      firma_imagen_url: "",
    };

  const set = (tipo: Firmante["tipo"], patch: Partial<Firmante>) => {
    const next: Firmante = { ...get(tipo), ...patch };
    update({ firmantes: [...r.firmantes.filter((f) => f.tipo !== tipo), next] });
  };

  return (
    <div className="space-y-4">
      {FIRMANTES.map((f) => {
        const val = get(f.tipo);
        return (
          <Section key={f.tipo} title={f.label}>
            <Field label={`Nombre y apellido${f.obligatorio ? " *" : ""}`}>
              <Input
                value={val.nombre_completo}
                onChange={(e) => set(f.tipo, { nombre_completo: e.target.value })}
              />
            </Field>
            <Field label={`Cargo${f.obligatorio ? " *" : ""}`}>
              <Input value={val.cargo} onChange={(e) => set(f.tipo, { cargo: e.target.value })} />
            </Field>
            <Field label={`Número de cédula${f.obligatorio ? " *" : ""}`}>
              <Input
                inputMode="numeric"
                value={val.cedula}
                onChange={(e) => set(f.tipo, { cedula: e.target.value })}
              />
            </Field>
            <Field label={`Firma${f.obligatorio ? " *" : ""}`}>
              <SignaturePad value={val.firma_imagen_url} onChange={(d) => set(f.tipo, { firma_imagen_url: d })} />
            </Field>
          </Section>
        );
      })}
    </div>
  );
}

function Paso9({
  r,
  clientes,
  areas,
  onFinalizar,
}: {
  r: Reporte;
  clientes: Cliente[];
  areas: Area[];
  onFinalizar: () => void;
}) {
  const resumen = useMemo(
    () => [
      ["Cliente", clientes.find((c) => c.id === r.cliente_id)?.razon_social ?? "—"],
      ["Área", areas.find((a) => a.id === r.area_id)?.nombre ?? "—"],
      ["Equipo", r.equipo_descripcion || "—"],
      ["Ciudad", r.ciudad || "—"],
      ["Responsable", r.responsable_equipo || "—"],
      ["Servicio", SERVICIOS.find((s) => s.value === r.servicio_por)?.label ?? "—"],
      ["Cobertura", r.tipo_servicio],
      ["Periodicidad", `${r.periodicidad_meses} meses`],
      ["Checklist completo", `${r.actividades.filter((a) => a.resultado).length}/18`],
      ["Fotografías", `${r.fotografias.length}/8`],
      ["Firmas", String(r.firmantes.filter((f) => f.firma_imagen_url).length)],
      ["Estado final", ESTADOS_FINALES.find((e) => e.value === r.estado_final)?.label ?? "—"],
    ],
    [r, clientes, areas],
  );

  return (
    <Section title="Revisión final">
      <dl className="divide-y divide-border rounded-lg border border-border">
        {resumen.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 px-3 py-2 text-sm">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-right font-medium text-deep">{v}</dd>
          </div>
        ))}
      </dl>
      <Button className="w-full" size="lg" onClick={onFinalizar}>
        <FileDown className="mr-2 size-5" /> Finalizar Reporte y generar PDF
      </Button>
    </Section>
  );
}

function PasoPruebas({ r, update }: P) {
  const pruebas = r.pruebas ?? [];
  const set = (id: string, p: Partial<PruebaMetrologia>) =>
    update({ pruebas: pruebas.map((x) => (x.id === id ? { ...x, ...p } : x)) });

  return (
    <Section title="Registro de pruebas realizadas (opcional)">
      <p className="text-xs text-muted-foreground">
        Metrología y calibración. Si no aplica, deja la tabla vacía y continúa.
      </p>
      <div className="mt-3 space-y-3">
        {pruebas.map((p, i) => (
          <Card key={p.id} className="border-border">
            <CardContent className="space-y-2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-muted-foreground">Prueba N° {i + 1}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar prueba"
                  onClick={() => update({ pruebas: pruebas.filter((x) => x.id !== p.id) })}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
              <Input
                placeholder="Parámetro medido"
                value={p.parametro_medido}
                onChange={(e) => set(p.id, { parametro_medido: e.target.value })}
              />
              <div className="grid grid-cols-3 gap-2">
                <Input
                  placeholder="Magnitud"
                  value={p.magnitud_parametro}
                  onChange={(e) => set(p.id, { magnitud_parametro: e.target.value })}
                />
                <Input
                  placeholder="Configurado"
                  value={p.valor_configurado}
                  onChange={(e) => set(p.id, { valor_configurado: e.target.value })}
                />
                <Input
                  placeholder="Medido"
                  value={p.valor_medido}
                  onChange={(e) => set(p.id, { valor_medido: e.target.value })}
                />
              </div>
              <Textarea
                placeholder="Observaciones"
                value={p.observaciones}
                onChange={(e) => set(p.id, { observaciones: e.target.value })}
              />
            </CardContent>
          </Card>
        ))}
      </div>
      <Button
        variant="outline"
        className="mt-3 w-full"
        onClick={() =>
          update({
            pruebas: [
              ...pruebas,
              {
                id: uid(),
                nro_prueba: pruebas.length + 1,
                parametro_medido: "",
                magnitud_parametro: "",
                valor_configurado: "",
                valor_medido: "",
                observaciones: "",
              },
            ],
          })
        }
      >
        <Plus className="mr-1 size-4" /> Agregar prueba
      </Button>
    </Section>
  );
}

function PasoRepuestos({ r, update }: P) {
  const repuestos = r.repuestos ?? [];
  const set = (id: string, p: Partial<Repuesto>) =>
    update({ repuestos: repuestos.map((x) => (x.id === id ? { ...x, ...p } : x)) });

  return (
    <Section title="Repuestos requeridos (opcional)">
      <p className="text-xs text-muted-foreground">
        Registra los spare parts necesarios. Se incluirán en el PDF solo si hay ítems.
      </p>
      <div className="mt-3 space-y-3">
        {repuestos.map((p, i) => (
          <Card key={p.id} className="border-border">
            <CardContent className="space-y-2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-muted-foreground">Ítem {i + 1}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar repuesto"
                  onClick={() => update({ repuestos: repuestos.filter((x) => x.id !== p.id) })}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  type="number"
                  min={1}
                  placeholder="Cant."
                  value={p.cantidad}
                  onChange={(e) => set(p.id, { cantidad: Number(e.target.value) || 1 })}
                />
                <Input
                  className="col-span-2"
                  placeholder="Número de parte"
                  value={p.numero_parte}
                  onChange={(e) => set(p.id, { numero_parte: e.target.value })}
                />
              </div>
              <Input
                placeholder="Descripción"
                value={p.descripcion}
                onChange={(e) => set(p.id, { descripcion: e.target.value })}
              />
              <Textarea
                placeholder="Observaciones"
                value={p.observaciones}
                onChange={(e) => set(p.id, { observaciones: e.target.value })}
              />
            </CardContent>
          </Card>
        ))}
      </div>
      <Button
        variant="outline"
        className="mt-3 w-full"
        onClick={() =>
          update({
            repuestos: [
              ...repuestos,
              { id: uid(), cantidad: 1, numero_parte: "", descripcion: "", observaciones: "" },
            ],
          })
        }
      >
        <Plus className="mr-1 size-4" /> Agregar repuesto
      </Button>
    </Section>
  );
}
