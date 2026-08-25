import { openDB, type IDBPDatabase } from "idb";
import type { Area, CatalogoEquipo, CatalogoEstablecimiento, Cliente, Equipo, Reporte } from "./types";

const DB_NAME = "tio-biomedico";
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (typeof window === "undefined") throw new Error("IndexedDB solo en el navegador");
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("reportes")) db.createObjectStore("reportes", { keyPath: "id" });
        if (!db.objectStoreNames.contains("clientes")) db.createObjectStore("clientes", { keyPath: "id" });
        if (!db.objectStoreNames.contains("areas")) db.createObjectStore("areas", { keyPath: "id" });
        if (!db.objectStoreNames.contains("equipos")) db.createObjectStore("equipos", { keyPath: "id" });
        if (!db.objectStoreNames.contains("catalogo")) db.createObjectStore("catalogo", { keyPath: "id" });
        if (!db.objectStoreNames.contains("establecimientos"))
          db.createObjectStore("establecimientos", { keyPath: "id" });
      },
    });
  }
  return dbPromise;
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

async function all<T>(store: string): Promise<T[]> {
  return (await (await getDB()).getAll(store)) as T[];
}
async function put<T>(store: string, value: T): Promise<T> {
  await (await getDB()).put(store, value);
  return value;
}

export const dbReportes = {
  all: () => all<Reporte>("reportes"),
  get: async (id: string) => ((await (await getDB()).get("reportes", id)) as Reporte | undefined) ?? null,
  save: (r: Reporte) => put("reportes", { ...r, actualizado_en: new Date().toISOString() }),
  remove: async (id: string) => (await getDB()).delete("reportes", id),
};

export const dbClientes = {
  all: () => all<Cliente>("clientes"),
  save: (c: Cliente) => put("clientes", c),
};

export const dbAreas = {
  all: () => all<Area>("areas"),
  save: (a: Area) => put("areas", a),
};

export const dbCatalogo = {
  all: () => all<CatalogoEquipo>("catalogo"),
  save: (c: CatalogoEquipo) => put("catalogo", c),
};

export const dbEstablecimientos = {
  all: () => all<CatalogoEstablecimiento>("establecimientos"),
  save: (c: CatalogoEstablecimiento) => put("establecimientos", c),
};

export const dbEquipos = {
  all: () => all<Equipo>("equipos"),
  get: async (id: string) => ((await (await getDB()).get("equipos", id)) as Equipo | undefined) ?? null,
  save: (e: Equipo) => put("equipos", e),
};
