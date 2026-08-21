import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarClock, FileText, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { dbAreas, dbClientes, dbEquipos, uid } from "@/lib/db";
import { useSesion } from "@/lib/auth";
import { generarPDFCronograma, generarPDFInventario } from "@/lib/pdf-consolidado";
import type { Cliente } from "@/lib/types";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Administración y auditoría — Tío Biomédico" },
      {
        name: "description",
        content: "Panel de administrador: catálogo de clientes, auditoría de reportes sincronizados y control de técnicos.",
      },
      { property: "og:title", content: "Administración — Tío Biomédico" },
      { property: "og:description", content: "Gestión de catálogo de clientes y auditoría general de mantenimientos." },
    ],
  }),
  component: AdminPage,
});

type ReporteAuditoria = {
  id: string;
  numero_secuencial: number | null;
  fecha_ejecucion: string;
  estado: string | null;
  equipo_serie: string | null;
  cliente_id: string | null;
};

function AdminPage() {
  const { rol, cargando } = useSesion();
  const navigate = useNavigate();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [reportes, setReportes] = useState<ReporteAuditoria[]>([]);
  const [razon, setRazon] = useState("");
  const [ruc, setRuc] = useState("");

  const load = useCallback(async () => {
    setClientes(await dbClientes.all());
    const { data } = await supabase
      .from("reportes")
      .select("id, numero_secuencial, fecha_ejecucion, estado, equipo_serie, cliente_id")
      .order("fecha_ejecucion", { ascending: false })
      .limit(200);
    setReportes((data ?? []) as ReporteAuditoria[]);
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  if (!cargando && rol !== "ADMIN") {
    return (
      <AppShell>
        <Card className="border-dashed">
          <CardContent className="space-y-3 p-8 text-center text-sm text-muted-foreground">
            Esta sección es exclusiva para administradores.
            <Button className="mt-2 w-full" onClick={() => navigate({ to: "/" })}>
              Volver al panel
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const crearCliente = async () => {
    if (!razon) {
      toast.error("Razón social requerida");
      return;
    }
    await dbClientes.save({ id: uid(), razon_social: razon, ruc_cedula: ruc || "N/A", _dirty: true });
    setRazon("");
    setRuc("");
    await load();
    toast.success("Cliente agregado al catálogo");
  };

  const informe = async (c: Cliente, tipo: "inventario" | "cronograma") => {
    const equipos = (await dbEquipos.all()).filter((e) => e.cliente_id === c.id);
    if (equipos.length === 0) {
      toast.error("Este establecimiento no tiene equipos registrados");
      return;
    }
    if (tipo === "inventario") generarPDFInventario(c, equipos, await dbAreas.all());
    else generarPDFCronograma(c, equipos);
    toast.success("PDF generado");
  };


  return (
    <AppShell onSynced={load}>
      <h1 className="flex items-center gap-2 text-xl font-bold text-deep">
        <ShieldCheck className="size-5 text-primary" /> Administración
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">Catálogo de clientes y auditoría de todos los reportes.</p>

      <Card className="mt-4 border-border shadow-[var(--shadow-card)]">
        <CardContent className="space-y-3 p-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-deep">Nuevo cliente</h2>
          <Input placeholder="Razón social" value={razon} onChange={(e) => setRazon(e.target.value)} />
          <Input placeholder="RUC / Cédula" value={ruc} onChange={(e) => setRuc(e.target.value)} />
          <Button className="w-full" onClick={crearCliente}>
            Guardar cliente
          </Button>
        </CardContent>
      </Card>

      <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Clientes ({clientes.length})
      </h2>
      <div className="mt-2 space-y-2">
        {clientes.map((c) => (
          <Card key={c.id} className="border-border">
            <CardContent className="space-y-3 p-3 text-sm">
              <div className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate font-medium text-deep">{c.razon_social}</span>
                <span className="text-xs text-muted-foreground">{c.ruc_cedula}</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button variant="outline" size="sm" onClick={() => informe(c, "inventario")}>
                  <FileText className="mr-1 size-4" /> Generar PDF de Inventario
                </Button>
                <Button variant="outline" size="sm" onClick={() => informe(c, "cronograma")}>
                  <CalendarClock className="mr-1 size-4" /> Generar PDF de Cronograma
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>


      <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Auditoría de reportes ({reportes.length})
      </h2>
      <div className="mt-2 space-y-2">
        {reportes.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              Aún no hay reportes sincronizados en el servidor.
            </CardContent>
          </Card>
        )}
        {reportes.map((r) => (
          <Card key={r.id} className="border-border">
            <CardContent className="flex items-center gap-3 p-3 text-sm">
              <span className="font-bold text-primary">
                Nro {String(r.numero_secuencial ?? 0).padStart(3, "0")}
              </span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {clientes.find((c) => c.id === r.cliente_id)?.razon_social ?? "Cliente externo"} ·{" "}
                {r.fecha_ejecucion}
              </span>
              <Badge className="border-0 bg-secondary text-[10px] text-secondary-foreground">{r.estado}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
