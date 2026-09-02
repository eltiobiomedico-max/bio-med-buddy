export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      actividades_checklist: {
        Row: {
          id: string
          numero_actividad: number
          observacion: string | null
          reporte_id: string
          resultado: Database["public"]["Enums"]["resultado_actividad"]
        }
        Insert: {
          id?: string
          numero_actividad: number
          observacion?: string | null
          reporte_id: string
          resultado: Database["public"]["Enums"]["resultado_actividad"]
        }
        Update: {
          id?: string
          numero_actividad?: number
          observacion?: string | null
          reporte_id?: string
          resultado?: Database["public"]["Enums"]["resultado_actividad"]
        }
        Relationships: [
          {
            foreignKeyName: "actividades_checklist_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      areas: {
        Row: {
          cliente_id: string | null
          creado_en: string | null
          creado_por: string | null
          id: string
          nombre: string
          origen: Database["public"]["Enums"]["origen_registro"] | null
        }
        Insert: {
          cliente_id?: string | null
          creado_en?: string | null
          creado_por?: string | null
          id?: string
          nombre: string
          origen?: Database["public"]["Enums"]["origen_registro"] | null
        }
        Update: {
          cliente_id?: string | null
          creado_en?: string | null
          creado_por?: string | null
          id?: string
          nombre?: string
          origen?: Database["public"]["Enums"]["origen_registro"] | null
        }
        Relationships: [
          {
            foreignKeyName: "areas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_equipos: {
        Row: {
          categoria: string
          creado_en: string | null
          id: string
          nombre: string
        }
        Insert: {
          categoria: string
          creado_en?: string | null
          id?: string
          nombre: string
        }
        Update: {
          categoria?: string
          creado_en?: string | null
          id?: string
          nombre?: string
        }
        Relationships: []
      }
      catalogo_establecimientos: {
        Row: {
          creado_en: string | null
          id: string
          nombre: string
          ubicacion_ciudad: string
        }
        Insert: {
          creado_en?: string | null
          id?: string
          nombre: string
          ubicacion_ciudad: string
        }
        Update: {
          creado_en?: string | null
          id?: string
          nombre?: string
          ubicacion_ciudad?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          ciudad: string | null
          contacto_nombre: string | null
          contacto_telefono: string | null
          creado_en: string | null
          creado_por: string | null
          direccion: string | null
          email: string | null
          id: string
          origen: Database["public"]["Enums"]["origen_registro"] | null
          razon_social: string
          ruc_cedula: string
        }
        Insert: {
          ciudad?: string | null
          contacto_nombre?: string | null
          contacto_telefono?: string | null
          creado_en?: string | null
          creado_por?: string | null
          direccion?: string | null
          email?: string | null
          id?: string
          origen?: Database["public"]["Enums"]["origen_registro"] | null
          razon_social: string
          ruc_cedula: string
        }
        Update: {
          ciudad?: string | null
          contacto_nombre?: string | null
          contacto_telefono?: string | null
          creado_en?: string | null
          creado_por?: string | null
          direccion?: string | null
          email?: string | null
          id?: string
          origen?: Database["public"]["Enums"]["origen_registro"] | null
          razon_social?: string
          ruc_cedula?: string
        }
        Relationships: []
      }
      cotizaciones: {
        Row: {
          cliente_id: string
          codigo_proforma: string
          creado_en: string | null
          creado_por: string | null
          estado: Database["public"]["Enums"]["estado_proforma"] | null
          fecha_emision: string
          fecha_vigencia: string | null
          id: string
          iva: number
          subtotal: number
          total_neto: number
        }
        Insert: {
          cliente_id: string
          codigo_proforma: string
          creado_en?: string | null
          creado_por?: string | null
          estado?: Database["public"]["Enums"]["estado_proforma"] | null
          fecha_emision?: string
          fecha_vigencia?: string | null
          id?: string
          iva?: number
          subtotal?: number
          total_neto?: number
        }
        Update: {
          cliente_id?: string
          codigo_proforma?: string
          creado_en?: string | null
          creado_por?: string | null
          estado?: Database["public"]["Enums"]["estado_proforma"] | null
          fecha_emision?: string
          fecha_vigencia?: string | null
          id?: string
          iva?: number
          subtotal?: number
          total_neto?: number
        }
        Relationships: [
          {
            foreignKeyName: "cotizaciones_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      equipos: {
        Row: {
          activo_fijo: string | null
          area_id: string | null
          catalogo_equipo_id: string | null
          cliente_id: string | null
          creado_en: string | null
          creado_por: string | null
          descripcion: string
          es_personalizado: boolean | null
          estado_actual: Database["public"]["Enums"]["estado_equipo"] | null
          fecha_proximo_mantenimiento: string | null
          fecha_ultimo_mantenimiento: string | null
          id: string
          id_equipo_correlativo: string | null
          marca: string | null
          modelo: string | null
          origen: Database["public"]["Enums"]["origen_registro"] | null
          periodicidad_sugerida_meses: number | null
          serie: string | null
        }
        Insert: {
          activo_fijo?: string | null
          area_id?: string | null
          catalogo_equipo_id?: string | null
          cliente_id?: string | null
          creado_en?: string | null
          creado_por?: string | null
          descripcion: string
          es_personalizado?: boolean | null
          estado_actual?: Database["public"]["Enums"]["estado_equipo"] | null
          fecha_proximo_mantenimiento?: string | null
          fecha_ultimo_mantenimiento?: string | null
          id?: string
          id_equipo_correlativo?: string | null
          marca?: string | null
          modelo?: string | null
          origen?: Database["public"]["Enums"]["origen_registro"] | null
          periodicidad_sugerida_meses?: number | null
          serie?: string | null
        }
        Update: {
          activo_fijo?: string | null
          area_id?: string | null
          catalogo_equipo_id?: string | null
          cliente_id?: string | null
          creado_en?: string | null
          creado_por?: string | null
          descripcion?: string
          es_personalizado?: boolean | null
          estado_actual?: Database["public"]["Enums"]["estado_equipo"] | null
          fecha_proximo_mantenimiento?: string | null
          fecha_ultimo_mantenimiento?: string | null
          id?: string
          id_equipo_correlativo?: string | null
          marca?: string | null
          modelo?: string | null
          origen?: Database["public"]["Enums"]["origen_registro"] | null
          periodicidad_sugerida_meses?: number | null
          serie?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipos_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipos_catalogo_equipo_id_fkey"
            columns: ["catalogo_equipo_id"]
            isOneToOne: false
            referencedRelation: "catalogo_equipos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      firmantes: {
        Row: {
          cargo: string
          cedula: string | null
          firma_imagen_url: string
          firmado_en: string | null
          id: string
          nombre_completo: string
          reporte_id: string
          tipo: Database["public"]["Enums"]["tipo_firmante"]
        }
        Insert: {
          cargo: string
          cedula?: string | null
          firma_imagen_url: string
          firmado_en?: string | null
          id?: string
          nombre_completo: string
          reporte_id: string
          tipo: Database["public"]["Enums"]["tipo_firmante"]
        }
        Update: {
          cargo?: string
          cedula?: string | null
          firma_imagen_url?: string
          firmado_en?: string | null
          id?: string
          nombre_completo?: string
          reporte_id?: string
          tipo?: Database["public"]["Enums"]["tipo_firmante"]
        }
        Relationships: [
          {
            foreignKeyName: "firmantes_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      fotografias: {
        Row: {
          archivo_url: string
          creado_en: string | null
          id: string
          leyenda: string
          orden: number
          reporte_id: string
          tomada_offline: boolean | null
        }
        Insert: {
          archivo_url: string
          creado_en?: string | null
          id?: string
          leyenda: string
          orden: number
          reporte_id: string
          tomada_offline?: boolean | null
        }
        Update: {
          archivo_url?: string
          creado_en?: string | null
          id?: string
          leyenda?: string
          orden?: number
          reporte_id?: string
          tomada_offline?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "fotografias_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      herramientas_utilizadas: {
        Row: {
          id: string
          marca: string | null
          modelo: string | null
          nombre: string
          observacion: string | null
          reporte_id: string
          serie: string | null
        }
        Insert: {
          id?: string
          marca?: string | null
          modelo?: string | null
          nombre: string
          observacion?: string | null
          reporte_id: string
          serie?: string | null
        }
        Update: {
          id?: string
          marca?: string | null
          modelo?: string | null
          nombre?: string
          observacion?: string | null
          reporte_id?: string
          serie?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "herramientas_utilizadas_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          cedula: string | null
          creado_en: string | null
          id: string
          nombre_completo: string
          rol: Database["public"]["Enums"]["usuario_rol"]
        }
        Insert: {
          cedula?: string | null
          creado_en?: string | null
          id: string
          nombre_completo: string
          rol?: Database["public"]["Enums"]["usuario_rol"]
        }
        Update: {
          cedula?: string | null
          creado_en?: string | null
          id?: string
          nombre_completo?: string
          rol?: Database["public"]["Enums"]["usuario_rol"]
        }
        Relationships: []
      }
      pruebas_metrologia: {
        Row: {
          id: string
          magnitud_parametro: string
          nro_prueba: number
          observaciones: string | null
          parametro_medido: string
          reporte_id: string
          valor_configurado: string
          valor_medido: string
        }
        Insert: {
          id?: string
          magnitud_parametro: string
          nro_prueba: number
          observaciones?: string | null
          parametro_medido: string
          reporte_id: string
          valor_configurado: string
          valor_medido: string
        }
        Update: {
          id?: string
          magnitud_parametro?: string
          nro_prueba?: number
          observaciones?: string | null
          parametro_medido?: string
          reporte_id?: string
          valor_configurado?: string
          valor_medido?: string
        }
        Relationships: [
          {
            foreignKeyName: "pruebas_metrologia_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      reportes: {
        Row: {
          area_id: string | null
          ciudad: string | null
          cliente_id: string | null
          creado_en: string | null
          equipo_activo_fijo: string | null
          equipo_id: string | null
          equipo_marca: string | null
          equipo_modelo: string | null
          equipo_serie: string | null
          estado: Database["public"]["Enums"]["estado_reporte"] | null
          estado_final: Database["public"]["Enums"]["estado_equipo"] | null
          fecha_ejecucion: string
          finalizado_en: string | null
          id: string
          id_local_uuid: string
          numero_mantenimiento: string | null
          numero_secuencial: number | null
          periodicidad_meses: number | null
          responsable_equipo: string | null
          seccion3_aplica: boolean | null
          servicio_por: Database["public"]["Enums"]["servicio_tipo"]
          sincronizado_en: string | null
          tecnico_principal_id: string | null
          tipo_servicio: Database["public"]["Enums"]["contrato_tipo"]
          trabajo_realizado: string | null
        }
        Insert: {
          area_id?: string | null
          ciudad?: string | null
          cliente_id?: string | null
          creado_en?: string | null
          equipo_activo_fijo?: string | null
          equipo_id?: string | null
          equipo_marca?: string | null
          equipo_modelo?: string | null
          equipo_serie?: string | null
          estado?: Database["public"]["Enums"]["estado_reporte"] | null
          estado_final?: Database["public"]["Enums"]["estado_equipo"] | null
          fecha_ejecucion?: string
          finalizado_en?: string | null
          id?: string
          id_local_uuid: string
          numero_mantenimiento?: string | null
          numero_secuencial?: number | null
          periodicidad_meses?: number | null
          responsable_equipo?: string | null
          seccion3_aplica?: boolean | null
          servicio_por?: Database["public"]["Enums"]["servicio_tipo"]
          sincronizado_en?: string | null
          tecnico_principal_id?: string | null
          tipo_servicio?: Database["public"]["Enums"]["contrato_tipo"]
          trabajo_realizado?: string | null
        }
        Update: {
          area_id?: string | null
          ciudad?: string | null
          cliente_id?: string | null
          creado_en?: string | null
          equipo_activo_fijo?: string | null
          equipo_id?: string | null
          equipo_marca?: string | null
          equipo_modelo?: string | null
          equipo_serie?: string | null
          estado?: Database["public"]["Enums"]["estado_reporte"] | null
          estado_final?: Database["public"]["Enums"]["estado_equipo"] | null
          fecha_ejecucion?: string
          finalizado_en?: string | null
          id?: string
          id_local_uuid?: string
          numero_mantenimiento?: string | null
          numero_secuencial?: number | null
          periodicidad_meses?: number | null
          responsable_equipo?: string | null
          seccion3_aplica?: boolean | null
          servicio_por?: Database["public"]["Enums"]["servicio_tipo"]
          sincronizado_en?: string | null
          tecnico_principal_id?: string | null
          tipo_servicio?: Database["public"]["Enums"]["contrato_tipo"]
          trabajo_realizado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reportes_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reportes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reportes_equipo_id_fkey"
            columns: ["equipo_id"]
            isOneToOne: false
            referencedRelation: "equipos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reportes_equipo_id_fkey"
            columns: ["equipo_id"]
            isOneToOne: false
            referencedRelation: "vista_alarmas_mantenimiento"
            referencedColumns: ["equipo_id"]
          },
        ]
      }
      repuestos_requeridos: {
        Row: {
          cantidad: number
          descripcion: string
          id: string
          numero_parte: string | null
          observaciones: string | null
          reporte_id: string
        }
        Insert: {
          cantidad?: number
          descripcion: string
          id?: string
          numero_parte?: string | null
          observaciones?: string | null
          reporte_id: string
        }
        Update: {
          cantidad?: number
          descripcion?: string
          id?: string
          numero_parte?: string | null
          observaciones?: string | null
          reporte_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repuestos_requeridos_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      seccion3_respuestas: {
        Row: {
          detalle: Json | null
          id: string
          numero_actividad: number
          reporte_id: string
          respuesta: Database["public"]["Enums"]["respuesta_si_no"]
        }
        Insert: {
          detalle?: Json | null
          id?: string
          numero_actividad: number
          reporte_id: string
          respuesta: Database["public"]["Enums"]["respuesta_si_no"]
        }
        Update: {
          detalle?: Json | null
          id?: string
          numero_actividad?: number
          reporte_id?: string
          respuesta?: Database["public"]["Enums"]["respuesta_si_no"]
        }
        Relationships: [
          {
            foreignKeyName: "seccion3_respuestas_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
      voltajes: {
        Row: {
          id: string
          observacion: string | null
          reporte_id: string
          tipo: Database["public"]["Enums"]["tipo_voltaje"]
          valor: string | null
        }
        Insert: {
          id?: string
          observacion?: string | null
          reporte_id: string
          tipo: Database["public"]["Enums"]["tipo_voltaje"]
          valor?: string | null
        }
        Update: {
          id?: string
          observacion?: string | null
          reporte_id?: string
          tipo?: Database["public"]["Enums"]["tipo_voltaje"]
          valor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "voltajes_reporte_id_fkey"
            columns: ["reporte_id"]
            isOneToOne: false
            referencedRelation: "reportes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      vista_alarmas_mantenimiento: {
        Row: {
          cliente_nombre: string | null
          dias_restantes: number | null
          equipo_id: string | null
          equipo_nombre: string | null
          estado_alarma: string | null
          fecha_proximo_mantenimiento: string | null
          fecha_ultimo_mantenimiento: string | null
          marca: string | null
          modelo: string | null
          serie: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      asignar_numero_reporte: {
        Args: { p_reporte_id: string }
        Returns: number
      }
    }
    Enums: {
      contrato_tipo: "Garantia" | "Contrato"
      estado_equipo:
        | "OPERATIVO"
        | "OPERATIVO_CON_OBSERVACIONES"
        | "NO_OPERATIVO"
        | "PENDIENTE_REPUESTOS"
        | "PENDIENTE_INTERVENCION"
      estado_proforma: "PENDIENTE" | "APROBADA" | "RECHAZADA"
      estado_reporte:
        | "BORRADOR"
        | "PENDIENTE_SYNC"
        | "SINCRONIZANDO"
        | "SINCRONIZADO"
        | "FINALIZADO"
        | "ERROR_SYNC"
      origen_registro: "admin" | "campo"
      respuesta_si_no: "SI" | "NO" | "NA"
      resultado_actividad: "OK" | "FALLA" | "NA"
      servicio_tipo: "MP" | "MC" | "VT"
      tipo_firmante:
        | "tecnico_principal"
        | "tecnico_apoyo"
        | "representante_1"
        | "representante_2"
      tipo_voltaje: "fase_neutro" | "fase_tierra" | "neutro_tierra"
      usuario_rol: "ADMIN" | "TECNICO"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      contrato_tipo: ["Garantia", "Contrato"],
      estado_equipo: [
        "OPERATIVO",
        "OPERATIVO_CON_OBSERVACIONES",
        "NO_OPERATIVO",
        "PENDIENTE_REPUESTOS",
        "PENDIENTE_INTERVENCION",
      ],
      estado_proforma: ["PENDIENTE", "APROBADA", "RECHAZADA"],
      estado_reporte: [
        "BORRADOR",
        "PENDIENTE_SYNC",
        "SINCRONIZANDO",
        "SINCRONIZADO",
        "FINALIZADO",
        "ERROR_SYNC",
      ],
      origen_registro: ["admin", "campo"],
      respuesta_si_no: ["SI", "NO", "NA"],
      resultado_actividad: ["OK", "FALLA", "NA"],
      servicio_tipo: ["MP", "MC", "VT"],
      tipo_firmante: [
        "tecnico_principal",
        "tecnico_apoyo",
        "representante_1",
        "representante_2",
      ],
      tipo_voltaje: ["fase_neutro", "fase_tierra", "neutro_tierra"],
      usuario_rol: ["ADMIN", "TECNICO"],
    },
  },
} as const
