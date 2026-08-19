import { createFileRoute } from "@tanstack/react-router";
import { BellRing } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { dbAreas, dbClientes, dbEquipos } from "@/lib/db";
import { pullCatalogos } from "@/lib/sync";
import {
  addMonths,
  ALERTA_META,
  diasRestantes,
  nivelAlerta,
  type Area,
  type Cliente,
  type Equipo,
  type NivelAlerta,
} from "@/lib/types";

export const Route = createFileRoute("/alertas")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Alertas de mantenimiento — Tío Biomédico" },
      {
        name: "description",
        content:
          "Alarmas automáticas de próximos mantenimientos biomédicos: vencidos, críticos, próximos y al día según periodicidad.",
      },
      { property: "og:title", content: "Alertas de mantenimiento — Tío Biomédico" },
      {
        property: "og:description",
        content: "Semáforo de mantenimientos con badges de vencido, crítico, próximo y al día.",
      },
    ],
  }),
  component: Alertas,
});

export function calcularProximo(e: Equipo): string | null {
  return (
    e.fecha_proximo_mantenimiento ??
    (e.fecha_ultimo_mantenimiento ? addMonths(e.fecha_ultimo_mantenimiento, e.periodicidad_sugerida_meses) : null)
  );
}

const ORDEN: NivelAlerta[] = ["VENCIDO", "CRITICO", "PROXIMO", "AL_DIA"];

function Alertas() {
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [filtro, setFiltro] = useState<NivelAlerta | "TODOS">("TODOS");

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

  const lista = useMemo(
    () =>
      equipos
        .map((e) => {
          const prox = calcularProximo(e);
          return { equipo: e, prox, nivel: nivelAlerta(prox) };
        })
        .filter((x) => x.nivel !== null)
        .sort((a, b) => (a.prox ?? "").localeCompare(b.prox ?? "")),
    [equipos],
  );

  const conteo = useMemo(() => {
    const c: Record<NivelAlerta, number> = { VENCIDO: 0, CRITICO: 0, PROXIMO: 0, AL_DIA: 0 };
    lista.forEach((x) => (c[x.nivel!] += 1));
    return c;
  }, [lista]);

  const visibles = filtro === "TODOS" ? lista : lista.filter((x) => x.nivel === filtro);

  return (
    <AppShell onSynced={load}>
      <h1 className="flex items-center gap-2 text-xl font-bold text-deep">
        <BellRing className="size-5 text-primary" /> Alertas de mantenimiento
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Calculadas sumando la periodicidad a la última fecha de ejecución.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ORDEN.map((n) => (
          <button
            key={n}
            onClick={() => setFiltro(filtro === n ? "TODOS" : n)}
            className={`rounded-xl border p-3 text-left transition ${
              filtro === n ? "border-primary" : "border-border"
            }`}
          >
            <p className="text-2xl font-bold leading-none text-deep">{conteo[n]}</p>
            <Badge className={`mt-2 border-0 text-[10px] ${ALERTA_META[n].clase}`}>{ALERTA_META[n].label}</Badge>
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {visibles.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No hay equipos con mantenimiento programado en esta categoría.
            </CardContent>
          </Card>
        )}
        {visibles.map(({ equipo: e, prox, nivel }) => {
          const dias = prox ? diasRestantes(prox) : 0;
          return (
            <Card key={e.id} className="border-border shadow-[var(--shadow-card)]">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-deep">{e.descripcion}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {clientes.find((c) => c.id === e.cliente_id)?.razon_social ?? "Sin cliente"} ·{" "}
                    {areas.find((a) => a.id === e.area_id)?.nombre ?? "Sin área"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Próximo: {prox} ·{" "}
                    {dias < 0 ? `vencido hace ${Math.abs(dias)} días` : `faltan ${dias} días`} · cada{" "}
                    {e.periodicidad_sugerida_meses} meses
                  </p>
                </div>
                <Badge className={`border-0 text-[10px] ${ALERTA_META[nivel!].clase}`}>
                  {ALERTA_META[nivel!].label}
                </Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
