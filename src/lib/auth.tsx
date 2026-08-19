import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Rol = "ADMIN" | "TECNICO";

const CACHE_KEY = "tio-sesion";

export type Sesion = {
  userId: string | null;
  nombre: string;
  rol: Rol;
  cargando: boolean;
};

function leerCache(): { userId: string | null; nombre: string; rol: Rol } | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Sesión + rol del usuario. Funciona offline usando la última sesión cacheada. */
export function useSesion(): Sesion {
  const cache = leerCache();
  const [estado, setEstado] = useState<Omit<Sesion, "cargando">>({
    userId: cache?.userId ?? null,
    nombre: cache?.nombre ?? "",
    rol: cache?.rol ?? "TECNICO",
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;

    const cargar = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user ?? null;
        if (!user) {
          if (vivo) setCargando(false);
          return;
        }
        const { data: perfil } = await supabase
          .from("perfiles")
          .select("nombre_completo, rol")
          .eq("id", user.id)
          .maybeSingle();
        const next = {
          userId: user.id,
          nombre: perfil?.nombre_completo ?? user.email ?? "",
          rol: (perfil?.rol ?? "TECNICO") as Rol,
        };
        localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        if (vivo) setEstado(next);
      } catch {
        /* offline: se conserva el cache */
      } finally {
        if (vivo) setCargando(false);
      }
    };

    cargar();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        if (event === "SIGNED_OUT") {
          localStorage.removeItem(CACHE_KEY);
          setEstado({ userId: null, nombre: "", rol: "TECNICO" });
        } else {
          cargar();
        }
      }
    });
    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { ...estado, cargando };
}

export async function cerrarSesion() {
  localStorage.removeItem(CACHE_KEY);
  await supabase.auth.signOut();
}
