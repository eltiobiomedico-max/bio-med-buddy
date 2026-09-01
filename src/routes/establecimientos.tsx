import { createFileRoute } from "@tanstack/react-router";
import { Building2, CalendarClock, ChevronDown, FileText, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useSesion } from "@/lib/auth";
import { dbAreas, dbClientes, dbEquipos, dbReportes } from "@/lib/db";
import { generarPDFCronograma, generarPDFInventario } from "@/lib/pdf-consolidado";
import type { Area, Cliente, Equipo, Reporte } from "@/lib/types";

export const Route = createFileRoute("/establecimientos")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Establecimientos y mantenimientos — Tío Biomédico" },
      {
        name: "description",
        content:
          "Consulta los establecimientos atendidos, sus equipos intervenidos y emite PDF de inventario y cronograma sin conexión.",
      },
      { property: "og:title", content: "Establecimientos — Tío Biomédico" },
      {
        property: "og:description",
        content: "Inventario y cronograma de mantenimiento por establecimiento, disponible para técnicos y administradores.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EstablecimientosPage,
});

function EstablecimientosPage() {
  const { userId, rol } = useSesion();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [soloTrabajados, setSoloTrabajados] = useState(true);

  const load = useCallback(async () => {
    const [c, e, a, r] = await Promise.all([dbClientes.all(), dbEquipos.all(), dbAreas.all(), dbReportes.all()]);
    setClientes(c);
    setEquipos(e);
    setAreas(a);
    setReportes(r);
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const misReportes = useMemo(
    () => (rol === "ADMIN" || !userId ? reportes : reportes.filter((r) => !r.tecnico_id || r.tecnico_id === userId)),
    [reportes, rol, userId],
  );

  /** Equipos que el técnico efectivamente trabajó/inspeccionó en ese cliente. */
  const equiposDeCliente = useCallback(
    (clienteId: string) => {
      const delCliente = equipos.filter((e) => e.cliente_id === clienteId);
      if (!soloTrabajados) return delCliente;
      const reps = misReportes.filter((r) => r.cliente_id === clienteId);
      if (reps.length === 0) return delCliente;
      const ids = new Set(reps.map((r) => r.equipo_id).filter(Boolean) as string[]);
      const series = new Set(reps.map((r) => (r.equipo_serie || "").trim().toLowerCase()).filter(Boolean));
      const descs = new Set(reps.map((r) => (r.equipo_descripcion || "").trim().toLowerCase()).filter(Boolean));
      const filtrados = delCliente.filter(
        (e) =>
          ids.has(e.id) ||
          series.has((e.serie || "").trim().toLowerCase()) ||
          descs.has((e.descripcion || "").trim().toLowerCase()),
      );
      return filtrados.length > 0 ? filtrados : delCliente;
    },
    [equipos, misReportes, soloTrabajados],
  );

  const visibles = clientes.filter((c) =>
    `${c.razon_social} ${c.ruc_cedula} ${c.ciudad ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );

  const informe = (c: Cliente, tipo: "inventario" | "cronograma") => {
    const lista = equiposDeCliente(c.id);
    if (lista.length === 0) {
      toast.error("Este establecimiento no tiene equipos registrados");
      return;
    }
    if (tipo === "inventario") generarPDFInventario(c, lista, areas);
    else generarPDFCronograma(c, lista, misReportes.filter((r) => r.cliente_id === c.id));
    toast.success(`PDF generado con ${lista.length} equipo(s)`);
  };

  return (
    <AppShell onSynced={load}>
      <h1 className="flex items-center gap-2 text-xl font-bold text-deep">
        <Building2 className="size-5 text-primary" /> Establecimientos
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Emite el inventario y el cronograma de cada cliente. Todo se genera en tu dispositivo, incluso sin internet.
      </p>

      <div className="mt-4 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar establecimiento…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          className="size-4 accent-[hsl(var(--primary))]"
          checked={soloTrabajados}
          onChange={(e) => setSoloTrabajados(e.target.checked)}
        />
        Incluir solo los equipos que intervine en este establecimiento
      </label>

      <div className="mt-4 space-y-2">
        {visibles.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No hay establecimientos registrados localmente todavía.
            </CardContent>
          </Card>
        )}

        {visibles.map((c) => {
          const lista = equiposDeCliente(c.id);
          const reps = misReportes
            .filter((r) => r.cliente_id === c.id)
            .sort((a, b) => b.fecha_ejecucion.localeCompare(a.fecha_ejecucion));
          const open = abierto === c.id;
          return (
            <Card key={c.id} className="border-border">
              <CardContent className="space-y-3 p-3 text-sm">
                <button
                  className="flex w-full items-center gap-3 text-left"
                  onClick={() => setAbierto(open ? null : c.id)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-deep">{c.razon_social}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.ruc_cedula}
                      {c.ciudad ? ` · ${c.ciudad}` : ""}
                    </p>
                  </div>
                  <Badge className="border-0 bg-secondary text-[10px] text-secondary-foreground">
                    {lista.length} equipo(s)
                  </Badge>
                  <ChevronDown className={`size-4 text-muted-foreground transition ${open ? "rotate-180" : ""}`} />
                </button>

                <div className="grid gap-2 sm:grid-cols-2">
                  <Button variant="outline" size="sm" onClick={() => informe(c, "inventario")}>
                    <FileText className="mr-1 size-4" /> Generar PDF de Inventario
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => informe(c, "cronograma")}>
                    <CalendarClock className="mr-1 size-4" /> Generar PDF de Cronograma
                  </Button>
                </div>

                {open && (
                  <div className="space-y-1 rounded-lg bg-muted/40 p-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Mantenimientos registrados ({reps.length})
                    </p>
                    {reps.length === 0 && (
                      <p className="py-2 text-xs text-muted-foreground">Sin mantenimientos para este cliente.</p>
                    )}
                    {reps.map((r) => (
                      <div key={r.id} className="flex items-center gap-2 border-b border-border/60 py-1.5 last:border-0">
                        <span className="text-xs font-semibold text-primary">{r.servicio_por}</span>
                        <span className="min-w-0 flex-1 truncate text-xs text-deep">
                          {r.equipo_descripcion || "Equipo sin nombre"}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{r.fecha_ejecucion}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
