import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dbCatalogo } from "@/lib/db";
import type { CatalogoEquipo } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SeleccionEquipo = {
  nombre: string;
  catalogo_equipo_id: string | null;
  es_personalizado: boolean;
};

const PERSONALIZADO = "__personalizado__";

export function SelectorCatalogo({
  value,
  catalogoId,
  esPersonalizado,
  onChange,
  placeholder = "Buscar equipo en el catálogo…",
}: {
  value: string;
  catalogoId?: string | null;
  esPersonalizado?: boolean;
  onChange: (s: SeleccionEquipo) => void;
  placeholder?: string;
}) {
  const [items, setItems] = useState<CatalogoEquipo[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const orden = (rows: CatalogoEquipo[]) =>
      [...rows].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre));
    (async () => {
      let rows = await dbCatalogo.all();
      if (!rows.length && typeof navigator !== "undefined" && navigator.onLine) {
        const { supabase } = await import("@/integrations/supabase/client");
        const { data } = await supabase.from("catalogo_equipos").select("*").limit(1000);
        rows = (data ?? []).map((d) => ({ id: d.id, categoria: d.categoria, nombre: d.nombre }));
        for (const row of rows) await dbCatalogo.save(row);
      }
      setItems(orden(rows));
    })();
  }, []);

  const grupos = useMemo(() => {
    const map = new Map<string, CatalogoEquipo[]>();
    for (const it of items) {
      const arr = map.get(it.categoria) ?? [];
      arr.push(it);
      map.set(it.categoria, arr);
    }
    return [...map.entries()];
  }, [items]);

  const etiqueta = esPersonalizado
    ? `${value || "Equipo personalizado"} (personalizado)`
    : value || placeholder;

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn("w-full justify-between font-normal", !value && "text-muted-foreground")}
          >
            <span className="truncate">{etiqueta}</span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar equipo…" />
            <CommandList className="max-h-72">
              <CommandEmpty>Sin coincidencias en el catálogo.</CommandEmpty>
              {grupos.map(([categoria, lista]) => (
                <CommandGroup key={categoria} heading={categoria}>
                  {lista.map((it) => (
                    <CommandItem
                      key={it.id}
                      value={`${it.nombre} ${it.categoria}`}
                      onSelect={() => {
                        onChange({ nombre: it.nombre, catalogo_equipo_id: it.id, es_personalizado: false });
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 size-4",
                          catalogoId === it.id ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {it.nombre}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
              <CommandGroup>
                <CommandItem
                  value={PERSONALIZADO}
                  onSelect={() => {
                    onChange({ nombre: "", catalogo_equipo_id: null, es_personalizado: true });
                    setOpen(false);
                  }}
                >
                  <Plus className="mr-2 size-4 text-primary" />
                  Registrar equipo no listado (Personalizado)
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {esPersonalizado && (
        <Input
          autoFocus
          placeholder="Nombre del equipo personalizado"
          value={value}
          onChange={(e) => onChange({ nombre: e.target.value, catalogo_equipo_id: null, es_personalizado: true })}
        />
      )}
    </div>
  );
}
