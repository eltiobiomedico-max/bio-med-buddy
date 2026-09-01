import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Search, Wrench, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSesion } from "@/lib/auth";
import { dbClientes, dbReportes } from "@/lib/db";
import type { Cliente, Reporte } from "@/lib/types";

export const Route = createFileRoute("/buscar")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Búsqueda de informes — Tío Biomédico" },
      {
        name: "description",
        content:
          "Consulta reportes de mantenimiento por establecimiento, número de informe o rango de fechas, incluso sin conexión.",
      },
      { property: "og:title", content: "Búsqueda de informes — Tío Biomédico" },
      {
        property: "og:description",
        content: "Filtros dinámicos por establecimiento, número de informe y rango de fechas.",
      },
    ],
  }),
  component: BuscarPage,
});

const badgeClase: Record<string, string> = {
  BORRADOR: "bg-muted text-muted-foreground",
  PENDIENTE_SYNC: "bg-warning text-warning-foreground",
  SINCRONIZADO: "bg-success text-success-foreground",
};

const TODOS = "__todos__";

function BuscarPage() {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cliente, setCliente] = useState(TODOS);
  const [numero, setNumero] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const { userId, rol } = useSesion();

  const load = useCallback(async () => {
    const [r, c] = await Promise.all([dbReportes.all(), dbClientes.all()]);
    setReportes(r.sort((a, b) => b.fecha_ejecucion.localeCompare(a.fecha_ejecucion)));
    setClientes(c);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resultados = useMemo(() => {
    const base = rol === "ADMIN" || !userId ? reportes : reportes.filter((r) => !r.tecnico_id || r.tecnico_id === userId);
    return base.filter((r) => {
      if (cliente !== TODOS && r.cliente_id !== cliente) return false;
      if (numero.trim()) {
        const n = String(r.numero_secuencial ?? "").padStart(3, "0");
        if (!n.includes(numero.trim().padStart(3, "0")) && !n.includes(numero.trim())) return false;
      }
      if (desde && r.fecha_ejecucion < desde) return false;
      if (hasta && r.fecha_ejecucion > hasta) return false;
      return true;
    });
  }, [reportes, rol, userId, cliente, numero, desde, hasta]);

  const limpiar = () => {
    setCliente(TODOS);
    setNumero("");
    setDesde("");
    setHasta("");
  };

  return (
    <AppShell>
      <h1 className="text-xl font-bold text-deep">Búsqueda de informes</h1>
      <p className="mt-1 text-sm text-muted-foreground">Filtra por establecimiento, número de informe o fechas.</p>

      <Card className="mt-4 border-border">
        <CardContent className="space-y-3 p-4">
          <div>
            <Label className="text-xs font-semibold uppercase text-muted-foreground">Establecimiento</Label>
            <Select value={cliente} onValueChange={setCliente}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos</SelectItem>
                {clientes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.razon_social}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-semibold uppercase text-muted-foreground">Número de informe</Label>
            <Input className="mt-1" placeholder="Ej. 001" value={numero} onChange={(e) => setNumero(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Desde</Label>
              <Input className="mt-1" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Hasta</Label>
              <Input className="mt-1" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={limpiar}>
            <X className="mr-1 size-4" /> Limpiar filtros
          </Button>
        </CardContent>
      </Card>

      <div className="mt-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        <Search className="size-4" /> {resultados.length} resultado(s)
      </div>

      <div className="mt-3 space-y-2">
        {resultados.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No hay informes que coincidan con los filtros.
            </CardContent>
          </Card>
        )}
        {resultados.map((r) => (
          <Link key={r.id} to="/reporte/$id" params={{ id: r.id }} className="block">
            <Card className="border-border transition hover:border-primary/50">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-deep">
                  {r.servicio_por === "MP" ? <Wrench className="size-5" /> : <FileText className="size-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-deep">
                    {r.equipo_descripcion || "Reporte sin equipo asignado"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {clientes.find((c) => c.id === r.cliente_id)?.razon_social ?? "Sin cliente"} · {r.fecha_ejecucion}
                    {r.numero_secuencial ? ` · N° ${String(r.numero_secuencial).padStart(3, "0")}` : ""}
                  </p>
                </div>
                <Badge className={`${badgeClase[r.estado]} border-0 text-[10px]`}>{r.estado}</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
