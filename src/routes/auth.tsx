import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogIn, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Acceso técnicos y administradores — Tío Biomédico" },
      {
        name: "description",
        content: "Inicia sesión para sincronizar reportes de mantenimiento biomédico según tu rol de técnico o administrador.",
      },
      { property: "og:title", content: "Acceso — Tío Biomédico" },
      { property: "og:description", content: "Ingreso de técnicos y administradores a la plataforma de mantenimiento." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"login" | "registro">("login");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [cedula, setCedula] = useState("");
  const [cargando, setCargando] = useState(false);

  const enviar = async () => {
    if (!email || !pass) {
      toast.error("Correo y contraseña son obligatorios");
      return;
    }
    setCargando(true);
    try {
      if (modo === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
      } else {
        if (!nombre) throw new Error("Nombre completo requerido");
        const { data, error } = await supabase.auth.signUp({
          email,
          password: pass,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.user)
          await supabase
            .from("perfiles")
            .insert({ id: data.user.id, nombre_completo: nombre, cedula: cedula || null, rol: "TECNICO" });
      }
      toast.success("Sesión iniciada");
      navigate({ to: "/" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo completar la operación");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm border-border shadow-[var(--shadow-card)]">
        <CardContent className="space-y-4 p-6">
          <div>
            <h1 className="text-xl font-bold text-deep">Tío Biomédico</h1>
            <p className="text-sm text-muted-foreground">
              {modo === "login" ? "Ingresa con tu cuenta" : "Crea tu cuenta de técnico"}
            </p>
          </div>
          {modo === "registro" && (
            <>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">Nombre y apellido</Label>
                <Input value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">Cédula</Label>
                <Input inputMode="numeric" value={cedula} onChange={(e) => setCedula(e.target.value)} />
              </div>
            </>
          )}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Correo</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Contraseña</Label>
            <Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
          </div>
          <Button className="w-full" onClick={enviar} disabled={cargando}>
            {modo === "login" ? <LogIn className="mr-2 size-4" /> : <UserPlus className="mr-2 size-4" />}
            {modo === "login" ? "Entrar" : "Registrarme"}
          </Button>
          <Button
            variant="ghost"
            className="w-full text-xs"
            onClick={() => setModo(modo === "login" ? "registro" : "login")}
          >
            {modo === "login" ? "No tengo cuenta, registrarme" : "Ya tengo cuenta, iniciar sesión"}
          </Button>
          <Button variant="outline" className="w-full text-xs" onClick={() => navigate({ to: "/" })}>
            Continuar sin conexión (modo offline)
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
