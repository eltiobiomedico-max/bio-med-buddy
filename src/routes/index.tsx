import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CloudOff, CheckCircle2, FileText, Plus, Wrench, Boxes } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { dbClientes, dbEquipos, dbReportes, uid } from "@/lib/db";
import { nuevoReporte, type Cliente, type Reporte } from "@/lib/types";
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
  const [equipos, setEquipos] = useState(0);

  const load = useCallback(async () => {
    const [r, c, e] = await Promise.all([dbReportes.all(), dbClientes.all(), dbEquipos.all()]);
    setReportes(r.sort((a, b) => b.actualizado_en.localeCompare(a.actualizado_en)));
    setClientes(c);
    setEquipos(e.length);
  }, []);

  useEffect(() => {
    load();
    pullCatalogos()
      .then(load)
      .catch(() => undefined);
  }, [load]);

  const pendientes = reportes.filter((r) => r.estado === "PENDIENTE_SYNC").length;
  const completados = reportes.filter((r) => r.estado === "SINCRONIZADO").length;

  const crear = async () => {
    const r = nuevoReporte(uid());
    await dbReportes.save(r);
    navigate({ to: "/reporte/$id", params: { id: r.id } });
  };

  const stats = [
    { label: "Pendientes de sync", value: pendientes, icon: CloudOff, tone: "bg-warning/15 text-warning-foreground" },
    { label: "Equipos registrados", value: equipos, icon: Boxes, tone: "bg-primary/10 text-primary" },
    { label: "Mantenimientos completados", value: completados, icon: CheckCircle2, tone: "bg-success/15 text-success" },
  ];

  return (
    <AppShell onSynced={load}>
      <h1 className="text-xl font-bold text-deep">Panel de control</h1>
      <p className="mt-1 text-sm text-muted-foreground">Tus reportes se guardan localmente y se sincronizan solos.</p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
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

      <h2 className="mt-7 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Reportes</h2>
      <div className="mt-3 space-y-2">
        {reportes.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Aún no hay reportes. Crea el primero con el botón “+ Nuevo Reporte”.
            </CardContent>
          </Card>
        )}
        {reportes.map((r) => (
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
                    {r.numero_secuencial ? ` · N° ${String(r.numero_secuencial).padStart(5, "0")}` : ""}
                  </p>
                </div>
                <Badge className={`${badgeClase[r.estado]} border-0 text-[10px]`}>{r.estado}</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Button
        onClick={crear}
        className="fixed bottom-20 right-5 z-40 h-14 rounded-full px-6 text-base font-semibold shadow-[var(--shadow-float)]"
      >
        <Plus className="mr-1 size-5" /> Nuevo Reporte
      </Button>
    </AppShell>
  );
}
