import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { exportarTrabajos, filtrarReportes } from "@/lib/excel";
import type { Cliente, Reporte } from "@/lib/types";

export function ExportarTrabajos({
  reportes,
  clientes,
  tecnico,
}: {
  reportes: Reporte[];
  clientes: Cliente[];
  tecnico: string;
}) {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [abierto, setAbierto] = useState(false);

  const filtrados = filtrarReportes(reportes, { desde, hasta, clienteId });

  const exportar = (formato: "xlsx" | "csv") => {
    if (filtrados.length === 0) {
      toast.error("No hay trabajos que coincidan con el filtro");
      return;
    }
    const n = exportarTrabajos(filtrados, clientes, tecnico, formato);
    toast.success(`${n} trabajo(s) exportado(s) a ${formato.toUpperCase()}`);
  };

  return (
    <Card className="mt-4 border-border shadow-[var(--shadow-card)]">
      <CardContent className="p-4">
        <button className="flex w-full items-center gap-2 text-left" onClick={() => setAbierto((v) => !v)}>
          <FileSpreadsheet className="size-4 text-accent" />
          <span className="flex-1 text-sm font-bold uppercase tracking-wide text-deep">Exportar trabajos a Excel</span>
          <span className="text-xs text-muted-foreground">{abierto ? "Ocultar" : "Abrir"}</span>
        </button>

        {abierto && (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Fecha inicio</Label>
                <Input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Fecha fin</Label>
                <Input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Cliente / Establecimiento</Label>
              <select
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Todos los establecimientos</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.razon_social}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-muted-foreground">{filtrados.length} trabajo(s) coinciden con el filtro.</p>

            <div className="grid gap-2 sm:grid-cols-2">
              <Button onClick={() => exportar("xlsx")}>
                <FileSpreadsheet className="mr-1 size-4" /> Descargar .xlsx
              </Button>
              <Button variant="outline" onClick={() => exportar("csv")}>
                Descargar .csv
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
