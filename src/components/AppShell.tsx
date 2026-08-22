import { Link } from "@tanstack/react-router";
import { Activity, BellRing, Building2, LayoutDashboard, LogIn, LogOut, RefreshCw, ShieldCheck, Wifi, WifiOff, Boxes } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { cerrarSesion, useSesion } from "@/lib/auth";
import { sincronizar } from "@/lib/sync";
import { cn } from "@/lib/utils";

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    up();
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
  }, []);
  return online;
}

export function AppShell({ children, onSynced }: { children: ReactNode; onSynced?: () => void }) {
  const online = useOnline();
  const { userId, nombre, rol } = useSesion();
  const [syncing, setSyncing] = useState(false);

  const run = async () => {
    if (!navigator.onLine) {
      toast.error("Sin conexión: los datos se guardan localmente");
      return;
    }
    setSyncing(true);
    const res = await sincronizar();
    setSyncing(false);
    if (res.ok) toast.success(`${res.ok} reporte(s) sincronizado(s)`);
    else if (res.fail) toast.error(`${res.fail} reporte(s) con error de sincronización`);
    else toast.info("Todo está al día");
    onSynced?.();
  };

  useEffect(() => {
    const t = setInterval(() => {
      if (navigator.onLine) sincronizar().then((r) => r.ok && onSynced?.());
    }, 60000);
    const onUp = () => sincronizar().then((r) => r.ok && onSynced?.());
    window.addEventListener("online", onUp);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", onUp);
    };
  }, [onSynced]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-[image:var(--gradient-primary)] text-deep-foreground shadow-[var(--shadow-card)]">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-accent/90">
            <Activity className="size-5 text-accent-foreground" />
          </div>
          <div className="mr-auto">
            <p className="text-base font-bold leading-tight tracking-tight">Tío Biomédico</p>
            <p className="text-[11px] opacity-80">
              {userId ? `${nombre || "Usuario"} · ${rol === "ADMIN" ? "Administrador" : "Técnico"}` : "Modo offline · sin sesión"}
            </p>
          </div>
          <span
            className={cn(
              "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              online ? "bg-accent/90 text-accent-foreground" : "bg-warning text-warning-foreground",
            )}
          >
            {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
            {online ? "En línea" : "Offline"}
          </span>
          <button
            onClick={run}
            aria-label="Sincronizar"
            className="rounded-full bg-primary-foreground/15 p-2 transition hover:bg-primary-foreground/25"
          >
            <RefreshCw className={cn("size-4", syncing && "animate-spin")} />
          </button>
          {userId ? (
            <button
              onClick={() => cerrarSesion()}
              aria-label="Cerrar sesión"
              className="rounded-full bg-primary-foreground/15 p-2 transition hover:bg-primary-foreground/25"
            >
              <LogOut className="size-4" />
            </button>
          ) : (
            <Link
              to="/auth"
              aria-label="Iniciar sesión"
              className="rounded-full bg-primary-foreground/15 p-2 transition hover:bg-primary-foreground/25"
            >
              <LogIn className="size-4" />
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl">
          {[
            { to: "/", label: "Dashboard", icon: LayoutDashboard },
            { to: "/inventario", label: "Inventario", icon: Boxes },
            { to: "/establecimientos", label: "Clientes", icon: Building2 },
            { to: "/alertas", label: "Alertas", icon: BellRing },
            ...(rol === "ADMIN" ? [{ to: "/admin", label: "Admin", icon: ShieldCheck }] : []),
          ].map((i) => (
            <Link
              key={i.to}
              to={i.to}
              activeOptions={{ exact: i.to === "/" }}
              activeProps={{ className: "text-primary" }}
              inactiveProps={{ className: "text-muted-foreground" }}
              className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium"
            >
              <i.icon className="size-5" />
              {i.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
