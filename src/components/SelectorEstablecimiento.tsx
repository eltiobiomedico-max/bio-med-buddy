import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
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
import { dbClientes, dbEstablecimientos, uid } from "@/lib/db";
import type { CatalogoEstablecimiento, Cliente } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Selector de establecimiento con catálogo estándar (catalogo_establecimientos),
 * autocompletado de ciudad y opción de registro personalizado.
 */
export function SelectorEstablecimiento({
  clientes,
  clienteId,
  onSeleccionar,
  onCreado,
}: {
  clientes: Cliente[];
  clienteId: string | null;
  onSeleccionar: (cliente: Cliente) => void;
  onCreado: () => Promise<void> | void;
}) {
  const [catalogo, setCatalogo] = useState<CatalogoEstablecimiento[]>([]);
  const [open, setOpen] = useState(false);
  const [personalizado, setPersonalizado] = useState(false);
  const [form, setForm] = useState({ nombre: "", ciudad: "", ruc: "" });

  useEffect(() => {
    (async () => {
      let rows = await dbEstablecimientos.all();
      if (!rows.length && typeof navigator !== "undefined" && navigator.onLine) {
        const { supabase } = await import("@/integrations/supabase/client");
        const { data } = await supabase.from("catalogo_establecimientos").select("*").limit(1000);
        rows = (data ?? []).map((d) => ({
          id: d.id,
          nombre: d.nombre,
          ubicacion_ciudad: d.ubicacion_ciudad,
        }));
        for (const row of rows) await dbEstablecimientos.save(row);
      }
      setCatalogo(rows.sort((a, b) => a.ubicacion_ciudad.localeCompare(b.ubicacion_ciudad) || a.nombre.localeCompare(b.nombre)));
    })();
  }, []);

  const grupos = useMemo(() => {
    const map = new Map<string, CatalogoEstablecimiento[]>();
    for (const it of catalogo) {
      const arr = map.get(it.ubicacion_ciudad) ?? [];
      arr.push(it);
      map.set(it.ubicacion_ciudad, arr);
    }
    return [...map.entries()];
  }, [catalogo]);

  const actual = clientes.find((c) => c.id === clienteId);

  /** Reutiliza el cliente local si ya existe con ese nombre; si no, lo crea. */
  const usarEstablecimiento = async (nombre: string, ciudad: string, ruc?: string) => {
    const existente = clientes.find(
      (c) => c.razon_social.trim().toLowerCase() === nombre.trim().toLowerCase(),
    );
    if (existente) {
      const actualizado: Cliente = { ...existente, ciudad: existente.ciudad || ciudad };
      await dbClientes.save(actualizado);
      onSeleccionar(actualizado);
    } else {
      const nuevo: Cliente = {
        id: uid(),
        razon_social: nombre.trim(),
        ruc_cedula: ruc?.trim() || "N/A",
        ciudad,
        _dirty: true,
      };
      await dbClientes.save(nuevo);
      onSeleccionar(nuevo);
    }
    await onCreado();
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn("w-full justify-between font-normal", !actual && "text-muted-foreground")}
          >
            <span className="truncate">
              {actual ? `${actual.razon_social}${actual.ciudad ? ` · ${actual.ciudad}` : ""}` : "Buscar establecimiento…"}
            </span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar hospital / clínica…" />
            <CommandList className="max-h-72">
              <CommandEmpty>Sin coincidencias en el catálogo.</CommandEmpty>
              {clientes.length > 0 && (
                <CommandGroup heading="Registrados en este dispositivo">
                  {clientes.map((c) => (
                    <CommandItem
                      key={c.id}
                      value={`local ${c.razon_social} ${c.ciudad ?? ""}`}
                      onSelect={() => {
                        onSeleccionar(c);
                        setOpen(false);
                      }}
                    >
                      <Check className={cn("mr-2 size-4", clienteId === c.id ? "opacity-100" : "opacity-0")} />
                      <span className="truncate">
                        {c.razon_social}
                        {c.ciudad ? ` · ${c.ciudad}` : ""}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {grupos.map(([ciudad, lista]) => (
                <CommandGroup key={ciudad} heading={ciudad}>
                  {lista.map((it) => (
                    <CommandItem
                      key={it.id}
                      value={`${it.nombre} ${it.ubicacion_ciudad}`}
                      onSelect={() => usarEstablecimiento(it.nombre, it.ubicacion_ciudad)}
                    >
                      <Building2 className="mr-2 size-4 text-primary" />
                      <span className="truncate">{it.nombre}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
              <CommandGroup>
                <CommandItem
                  value="__personalizado__"
                  onSelect={() => {
                    setPersonalizado(true);
                    setOpen(false);
                  }}
                >
                  <Plus className="mr-2 size-4 text-primary" />
                  Registrar establecimiento personalizado
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {personalizado && (
        <div className="space-y-2 rounded-lg border border-primary/40 bg-secondary/60 p-3">
          <Input
            autoFocus
            placeholder="Nombre del establecimiento"
            value={form.nombre}
            onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
          />
          <Input
            placeholder="Ciudad"
            value={form.ciudad}
            onChange={(e) => setForm((f) => ({ ...f, ciudad: e.target.value }))}
          />
          <Input
            placeholder="RUC / Cédula (opcional)"
            value={form.ruc}
            onChange={(e) => setForm((f) => ({ ...f, ruc: e.target.value }))}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={async () => {
                if (!form.nombre.trim()) {
                  toast.error("Nombre del establecimiento requerido");
                  return;
                }
                await usarEstablecimiento(form.nombre, form.ciudad, form.ruc);
                setForm({ nombre: "", ciudad: "", ruc: "" });
                setPersonalizado(false);
                toast.success("Establecimiento registrado localmente");
              }}
            >
              <Check className="mr-1 size-4" /> Guardar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPersonalizado(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
