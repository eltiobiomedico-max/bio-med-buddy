import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dbAreas, dbClientes, dbEquipos } from "@/lib/db";
import { pullCatalogos } from "@/lib/sync";
import { addMonths, ESTADOS_FINALES, type Area, type Cliente, type Equipo } from "@/lib/types";

export const Route = createFileRoute("/inventario")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Inventario vivo y cronograma — Tío Biomédico" },
      {
        name: "description",
        content:
          "Consulta el inventario de equipos biomédicos, su último mantenimiento y la fecha del próximo según periodicidad.",
      },
      { property: "og:title", content: "Inventario vivo y cronograma — Tío Biomédico" },
      {
        property: "og:description",
        content: "Búsqueda y filtros de equipos con cronograma de mantenimientos calculado automáticamente.",
      },
    ],
  }),
  component: Inventario,
});

function Inventario() {
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState("todos");

  const load = useCallback(async () => {
    setEquipos(await dbEquipos.all());
    setClientes(await dbClientes.all());
    setAreas(await dbAreas.all());
  }, []);

  useEffect(() => {
    load();
    pullCatalogos()
      .then(load)
      .catch(() => undefined);
  }, [load]);

  const hoy = new Date().toISOString().slice(0, 10);

  const lista = useMemo(() => {
    return equipos
      .map((e) => {
        const prox =
          e.fecha_proximo_mantenimiento ??
          (e.fecha_ultimo_mantenimiento
            ? addMonths(e.fecha_ultimo_mantenimiento, e.periodicidad_sugerida_meses)
            : null);
        return { ...e, prox };
      })
      .filter((e) => {
        const t = `${e.descripcion} ${e.marca} ${e.modelo} ${e.serie} ${e.activo_fijo}`.toLowerCase();
        if (q && !t.includes(q.toLowerCase())) return false;
        if (filtro === "vencidos") return e.prox !== null && e.prox < hoy;
        if (filtro === "proximos") return e.prox !== null && e.prox >= hoy;
        if (filtro === "sin_historial") return !e.fecha_ultimo_mantenimiento;
        return true;
      })
      .sort((a, b) => (a.prox ?? "9999").localeCompare(b.prox ?? "9999"));
  }, [equipos, q, filtro, hoy]);

  return (
    <AppShell onSynced={load}>
      <h1 className="text-xl font-bold text-deep">Inventario vivo y cronograma</h1>
      <p className="mt-1 text-sm text-muted-foreground">{equipos.length} equipos registrados localmente.</p>

      <div className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por equipo, marca, serie…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={filtro} onValueChange={setFiltro}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="vencidos">Vencidos</SelectItem>
            <SelectItem value="proximos">Próximos</SelectItem>
            <SelectItem value="sin_historial">Sin historial</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 space-y-2">
        {lista.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No hay equipos que coincidan con la búsqueda.
            </CardContent>
          </Card>
        )}
        {lista.map((e) => {
          const vencido = e.prox !== null && e.prox < hoy;
          return (
            <Card key={e.id} className="border-border shadow-[var(--shadow-card)]">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-deep">{e.descripcion}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {clientes.find((c) => c.id === e.cliente_id)?.razon_social ?? "Sin cliente"} ·{" "}
                      {areas.find((a) => a.id === e.area_id)?.nombre ?? "Sin área"}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {[e.marca, e.modelo, e.serie && `S/N ${e.serie}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <Badge className="border-0 bg-secondary text-[10px] text-secondary-foreground">
                    {ESTADOS_FINALES.find((x) => x.value === e.estado_actual)?.label ?? e.estado_actual}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-md bg-muted px-2 py-1 text-muted-foreground">
                    Último: {e.fecha_ultimo_mantenimiento ?? "—"}
                  </span>
                  <span
                    className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold ${
                      vencido ? "bg-destructive/10 text-destructive" : "bg-success/15 text-success"
                    }`}
                  >
                    <CalendarClock className="size-3.5" />
                    Próximo: {e.prox ?? "—"} ({e.periodicidad_sugerida_meses} meses)
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
