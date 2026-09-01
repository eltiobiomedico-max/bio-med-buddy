import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BellRing,
  Boxes,
  CheckCircle2,
  ChevronRight,
  CloudOff,
  FilePlus2,
  FileText,
  Layers,
  Search,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ExportarTrabajos } from "@/components/ExportarTrabajos";
import { SelectorEstablecimiento } from "@/components/SelectorEstablecimiento";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dbClientes, dbEquipos, dbReportes, uid } from "@/lib/db";
import { useSesion } from "@/lib/auth";
import {
  ALERTA_META,
  addMonths,
  nivelAlerta,
  nuevoReporte,
  type Cliente,
  type Equipo,
  type NivelAlerta,
  type Reporte,
} from "@/lib/types";
import { pullCatalogos } from "@/lib/sync";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Tío Biomédico — Reportes de mantenimiento offline" },
      {
        name: "description",
        content:
          "Gestiona reportes de mantenimiento biomédico sin conexión: checklist, fotos, firmas y PDF con sincronización automática.",
      },
      { property: "og:title", content: "Tío Biomédico — Mantenimiento biomédico offline-first" },
      {
        property: "og:description",
        content: "Reportes técnicos, inventario vivo y cronograma de mantenimientos, incluso sin internet.",
      },
    ],
  }),
  component: Dashboard,
});

const badgeClase: Record<string, string> = {
  BORRADOR: "bg-muted text-muted-foreground",
  PENDIENTE_SYNC: "bg-warning text-warning-foreground",
  SINCRONIZADO: "bg-success text-success-foreground",
};

function Dashboard() {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [lote, setLote] = useState(false);
  const [cantidad, setCantidad] = useState(3);
  const [clienteLote, setClienteLote] = useState<Cliente | null>(null);
  const { userId, rol, nombre } = useSesion();

  const load = useCallback(async () => {
    const [r, c, e] = await Promise.all([dbReportes.all(), dbClientes.all(), dbEquipos.all()]);
    setReportes(r.sort((a, b) => b.actualizado_en.localeCompare(a.actualizado_en)));
    setClientes(c);
    setEquipos(e);
  }, []);

  useEffect(() => {
    load();
    pullCatalogos()
      .then(load)
      .catch(() => undefined);
  }, [load]);

  const visibles = rol === "ADMIN" || !userId ? reportes : reportes.filter((r) => !r.tecnico_id || r.tecnico_id === userId);

  const alertas = equipos
    .map((e) => {
      const prox =
        e.fecha_proximo_mantenimiento ??
        (e.fecha_ultimo_mantenimiento ? addMonths(e.fecha_ultimo_mantenimiento, e.periodicidad_sugerida_meses) : null);
      return { e, prox, nivel: nivelAlerta(prox) };
    })
    .filter((x) => x.nivel && x.nivel !== "AL_DIA")
    .sort((a, b) => (a.prox ?? "").localeCompare(b.prox ?? ""));

  const pendientes = visibles.filter((r) => r.estado === "PENDIENTE_SYNC").length;
  const completados = visibles.filter((r) => r.estado === "SINCRONIZADO").length;

  const crear = async () => {
    const r = { ...nuevoReporte(uid()), tecnico_id: userId };
    await dbReportes.save(r);
    navigate({ to: "/reporte/$id", params: { id: r.id } });
  };

  /** Genera N borradores consecutivos con el mismo establecimiento y ciudad. */
  const crearLote = async () => {
    const n = Math.min(Math.max(Math.round(cantidad) || 0, 1), 30);
    if (!clienteLote) {
      toast.error("Selecciona el establecimiento del lote");
      return;
    }
    const creados: Reporte[] = [];
    for (let i = 0; i < n; i++) {
      const r: Reporte = {
        ...nuevoReporte(uid()),
        tecnico_id: userId,
        cliente_id: clienteLote.id,
        ciudad: clienteLote.ciudad ?? "",
      };
      await dbReportes.save(r);
      creados.push(r);
    }
    await load();
    toast.success(`${n} borradores creados para ${clienteLote.razon_social}`);
    setLote(false);
    navigate({ to: "/reporte/$id", params: { id: creados[0]!.id } });
  };

  const stats = [
    { label: "Pendientes de sync", value: pendientes, icon: CloudOff, tone: "bg-warning/15 text-warning-foreground" },
    { label: "Equipos registrados", value: equipos.length, icon: Boxes, tone: "bg-primary/10 text-primary" },
    { label: "Mantenimientos completados", value: completados, icon: CheckCircle2, tone: "bg-success/15 text-success" },
  ];

  return (
    <AppShell onSynced={load}>
      <h1 className="text-xl font-bold text-deep">
        Hola{nombre ? `, ${nombre.split(" ")[0]}` : ""}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">¿Qué deseas hacer hoy?</p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button onClick={crear} className="text-left">
          <Card className="h-full border-primary/30 bg-primary/5 transition hover:border-primary">
            <CardContent className="p-4">
              <FilePlus2 className="size-6 text-primary" />
              <p className="mt-2 text-sm font-bold text-deep">1. Crear nuevo reporte</p>
              <p className="mt-1 text-xs text-muted-foreground">Wizard individual paso a paso.</p>
            </CardContent>
          </Card>
        </button>

        <button onClick={() => setLote((v) => !v)} className="text-left">
          <Card className="h-full border-accent/40 bg-accent/5 transition hover:border-accent">
            <CardContent className="p-4">
              <Layers className="size-6 text-accent" />
              <p className="mt-2 text-sm font-bold text-deep">2. Crear múltiples reportes</p>
              <p className="mt-1 text-xs text-muted-foreground">Varios equipos del mismo establecimiento.</p>
            </CardContent>
          </Card>
        </button>

        <Link to="/buscar" className="block">
          <Card className="h-full border-border transition hover:border-primary/50">
            <CardContent className="p-4">
              <Search className="size-6 text-deep" />
              <p className="mt-2 text-sm font-bold text-deep">3. Búsqueda de informes</p>
              <p className="mt-1 text-xs text-muted-foreground">Por establecimiento, número o fechas.</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {lote && (
        <Card className="mt-3 border-accent/40">
          <CardContent className="space-y-3 p-4">
            <div>
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Establecimiento</Label>
              <div className="mt-1">
                <SelectorEstablecimiento
                  clientes={clientes}
                  clienteId={clienteLote?.id ?? null}
                  onSeleccionar={setClienteLote}
                  onCreado={load}
                />
              </div>
            </div>
            <div>
              <Label className="text-xs font-semibold uppercase text-muted-foreground">
                Cantidad de equipos a revisar
              </Label>
              <Input
                type="number"
                min={1}
                max={30}
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={crearLote} className="flex-1">
                Generar borradores
              </Button>
              <Button variant="ghost" onClick={() => setLote(false)}>
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="border-border shadow-[var(--shadow-card)]">
            <CardContent className="flex items-center gap-3 p-4">
              <div className={`flex size-10 items-center justify-center rounded-xl ${s.tone}`}>
                <s.icon className="size-5" />
              </div>
              <div>
                <p className="text-2xl font-bold leading-none text-deep">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {alertas.length > 0 && (
        <Link to="/alertas" className="mt-4 block">
          <Card className="border-warning/40 bg-warning/10 transition hover:border-warning">
            <CardContent className="flex items-center gap-3 p-4">
              <BellRing className="size-5 text-warning-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-deep">
                  {alertas.length} equipo(s) requieren mantenimiento pronto
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Próximo: {alertas[0]!.e.descripcion} · {alertas[0]!.prox}
                </p>
              </div>
              <Badge className={`border-0 text-[10px] ${ALERTA_META[alertas[0]!.nivel as NivelAlerta].clase}`}>
                {ALERTA_META[alertas[0]!.nivel as NivelAlerta].label}
              </Badge>
              <ChevronRight className="size-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
      )}

      <ExportarTrabajos reportes={visibles} clientes={clientes} tecnico={nombre} />

      <h2 className="mt-7 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Historial de reportes</h2>
      <div className="mt-3 space-y-2">
        {visibles.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Aún no hay reportes. Crea el primero con “Crear nuevo reporte”.
            </CardContent>
          </Card>
        )}
        {visibles.slice(0, 20).map((r) => (
          <Link key={r.id} to="/reporte/$id" params={{ id: r.id }} className="block">
            <Card className="border-border transition hover:border-primary/50 hover:shadow-[var(--shadow-card)]">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-deep">
                  {r.servicio_por === "MP" ? <Wrench className="size-5" /> : <FileText className="size-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-deep">
                    {r.equipo_descripcion || "Reporte sin equipo asignado"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {clientes.find((c) => c.id === r.cliente_id)?.razon_social ?? "Sin cliente"} ·{" "}
                    {r.fecha_ejecucion}
                    {r.numero_secuencial ? ` · N° ${String(r.numero_secuencial).padStart(3, "0")}` : ""}
                  </p>
                </div>
                <Badge className={`${badgeClase[r.estado]} border-0 text-[10px]`}>{r.estado}</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
        {visibles.length > 20 && (
          <Link to="/buscar" className="block text-center text-xs font-semibold text-primary">
            Ver todos los informes →
          </Link>
        )}
      </div>
    </AppShell>
  );
}
