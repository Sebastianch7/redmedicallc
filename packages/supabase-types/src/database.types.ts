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
      aceptaciones_terminos: {
        Row: {
          account_id: string
          aceptado_at: string
          id: string
          version: string
        }
        Insert: {
          account_id: string
          aceptado_at?: string
          id?: string
          version: string
        }
        Update: {
          account_id?: string
          aceptado_at?: string
          id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "aceptaciones_terminos_version_fkey"
            columns: ["version"]
            isOneToOne: false
            referencedRelation: "terminos_plataforma"
            referencedColumns: ["version"]
          },
        ]
      }
      acuerdos_clinica: {
        Row: {
          accion: string
          cargo: string | null
          created_at: string
          documento: string | null
          fecha_firma: string | null
          firmante: string | null
          id: string
          motivo: string | null
          organization_id: string
          registrado_nombre: string | null
          registrado_por: string | null
          version: string | null
        }
        Insert: {
          accion: string
          cargo?: string | null
          created_at?: string
          documento?: string | null
          fecha_firma?: string | null
          firmante?: string | null
          id?: string
          motivo?: string | null
          organization_id: string
          registrado_nombre?: string | null
          registrado_por?: string | null
          version?: string | null
        }
        Update: {
          accion?: string
          cargo?: string | null
          created_at?: string
          documento?: string | null
          fecha_firma?: string | null
          firmante?: string | null
          id?: string
          motivo?: string | null
          organization_id?: string
          registrado_nombre?: string | null
          registrado_por?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acuerdos_clinica_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      admissions: {
        Row: {
          admitted_at: string
          bed: string | null
          created_at: string
          diagnosis: string | null
          discharged_at: string | null
          epicrisis: string | null
          epicrisis_data: Json | null
          id: string
          ingreso_data: Json | null
          insurance: string | null
          organization_id: string
          patient_id: string
          professional_id: string | null
          reason: string | null
          responsible_document: string | null
          responsible_name: string | null
          responsible_phone: string | null
          responsible_relation: string | null
          room: string | null
          status: string
        }
        Insert: {
          admitted_at?: string
          bed?: string | null
          created_at?: string
          diagnosis?: string | null
          discharged_at?: string | null
          epicrisis?: string | null
          epicrisis_data?: Json | null
          id?: string
          ingreso_data?: Json | null
          insurance?: string | null
          organization_id: string
          patient_id: string
          professional_id?: string | null
          reason?: string | null
          responsible_document?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          responsible_relation?: string | null
          room?: string | null
          status?: string
        }
        Update: {
          admitted_at?: string
          bed?: string | null
          created_at?: string
          diagnosis?: string | null
          discharged_at?: string | null
          epicrisis?: string | null
          epicrisis_data?: Json | null
          id?: string
          ingreso_data?: Json | null
          insurance?: string | null
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
          reason?: string | null
          responsible_document?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          responsible_relation?: string | null
          room?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "admissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      agenda_bloqueos: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          motivo: string | null
          organization_id: string
          professional_id: string | null
          starts_at: string
          tipo: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          motivo?: string | null
          organization_id: string
          professional_id?: string | null
          starts_at: string
          tipo?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          motivo?: string | null
          organization_id?: string
          professional_id?: string | null
          starts_at?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_bloqueos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_bloqueos_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      allergy_classes: {
        Row: {
          code: string
          keywords: string[]
          label: string
        }
        Insert: {
          code: string
          keywords?: string[]
          label: string
        }
        Update: {
          code?: string
          keywords?: string[]
          label?: string
        }
        Relationships: []
      }
      api_clientes: {
        Row: {
          activa: boolean
          clave_hash: string
          contacto: string | null
          creada_at: string
          creada_por: string | null
          entorno: string
          id: string
          limite_por_minuto: number
          nombre: string
          organizaciones: string[]
          permisos: string[]
          prefijo: string
          revocada_at: string | null
          revocada_por: string | null
          ultimo_uso_at: string | null
        }
        Insert: {
          activa?: boolean
          clave_hash: string
          contacto?: string | null
          creada_at?: string
          creada_por?: string | null
          entorno: string
          id?: string
          limite_por_minuto?: number
          nombre: string
          organizaciones?: string[]
          permisos?: string[]
          prefijo: string
          revocada_at?: string | null
          revocada_por?: string | null
          ultimo_uso_at?: string | null
        }
        Update: {
          activa?: boolean
          clave_hash?: string
          contacto?: string | null
          creada_at?: string
          creada_por?: string | null
          entorno?: string
          id?: string
          limite_por_minuto?: number
          nombre?: string
          organizaciones?: string[]
          permisos?: string[]
          prefijo?: string
          revocada_at?: string | null
          revocada_por?: string | null
          ultimo_uso_at?: string | null
        }
        Relationships: []
      }
      api_idempotencia: {
        Row: {
          clave: string
          cliente_id: string
          codigo: number
          created_at: string
          respuesta: Json
        }
        Insert: {
          clave: string
          cliente_id: string
          codigo: number
          created_at?: string
          respuesta: Json
        }
        Update: {
          clave?: string
          cliente_id?: string
          codigo?: number
          created_at?: string
          respuesta?: Json
        }
        Relationships: [
          {
            foreignKeyName: "api_idempotencia_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "api_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      api_llamadas: {
        Row: {
          cliente_id: string | null
          codigo: number
          created_at: string
          id: number
          ip: string | null
          metodo: string
          ms: number | null
          ruta: string
        }
        Insert: {
          cliente_id?: string | null
          codigo: number
          created_at?: string
          id?: never
          ip?: string | null
          metodo: string
          ms?: number | null
          ruta: string
        }
        Update: {
          cliente_id?: string | null
          codigo?: number
          created_at?: string
          id?: never
          ip?: string | null
          metodo?: string
          ms?: number | null
          ruta?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_llamadas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "api_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          api_cliente_id: string | null
          arrived_at: string | null
          attended_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          closed_at: string | null
          created_at: string
          ends_at: string
          external_id: string | null
          id: string
          is_telemedicine: boolean
          meet_url: string | null
          notes: string | null
          organization_id: string
          origen: string
          patient_id: string | null
          prevision: string | null
          professional_id: string
          reason: string | null
          recordatorio_encolado_at: string | null
          requiere_pago: boolean
          room: string | null
          sobrecupo: boolean
          sobrecupo_motivo: string | null
          starts_at: string
          status: string
          tarifa: number | null
          tarifa_moneda: string | null
          video_room: string | null
        }
        Insert: {
          api_cliente_id?: string | null
          arrived_at?: string | null
          attended_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          closed_at?: string | null
          created_at?: string
          ends_at: string
          external_id?: string | null
          id?: string
          is_telemedicine?: boolean
          meet_url?: string | null
          notes?: string | null
          organization_id: string
          origen?: string
          patient_id?: string | null
          prevision?: string | null
          professional_id: string
          reason?: string | null
          recordatorio_encolado_at?: string | null
          requiere_pago?: boolean
          room?: string | null
          sobrecupo?: boolean
          sobrecupo_motivo?: string | null
          starts_at: string
          status?: string
          tarifa?: number | null
          tarifa_moneda?: string | null
          video_room?: string | null
        }
        Update: {
          api_cliente_id?: string | null
          arrived_at?: string | null
          attended_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          closed_at?: string | null
          created_at?: string
          ends_at?: string
          external_id?: string | null
          id?: string
          is_telemedicine?: boolean
          meet_url?: string | null
          notes?: string | null
          organization_id?: string
          origen?: string
          patient_id?: string | null
          prevision?: string | null
          professional_id?: string
          reason?: string | null
          recordatorio_encolado_at?: string | null
          requiere_pago?: boolean
          room?: string | null
          sobrecupo?: boolean
          sobrecupo_motivo?: string | null
          starts_at?: string
          status?: string
          tarifa?: number | null
          tarifa_moneda?: string | null
          video_room?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_api_cliente_id_fkey"
            columns: ["api_cliente_id"]
            isOneToOne: false
            referencedRelation: "api_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_prevision_fkey"
            columns: ["prevision"]
            isOneToOne: false
            referencedRelation: "previsiones"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "appointments_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip: string | null
          organization_id: string
          patient_id: string | null
          user_id: string | null
          user_name: string | null
          user_role: string | null
          valor_anterior: Json | null
          valor_nuevo: Json | null
        }
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip?: string | null
          organization_id: string
          patient_id?: string | null
          user_id?: string | null
          user_name?: string | null
          user_role?: string | null
          valor_anterior?: Json | null
          valor_nuevo?: Json | null
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip?: string | null
          organization_id?: string
          patient_id?: string | null
          user_id?: string | null
          user_name?: string | null
          user_role?: string | null
          valor_anterior?: Json | null
          valor_nuevo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_org_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_paciente: {
        Row: {
          appointment_id: string | null
          canal: string
          created_at: string
          enviado_por: string | null
          id: string
          leido: boolean
          leido_at: string | null
          organization_id: string
          patient_id: string
          texto: string
          tipo: string
        }
        Insert: {
          appointment_id?: string | null
          canal?: string
          created_at?: string
          enviado_por?: string | null
          id?: string
          leido?: boolean
          leido_at?: string | null
          organization_id: string
          patient_id: string
          texto: string
          tipo?: string
        }
        Update: {
          appointment_id?: string | null
          canal?: string
          created_at?: string
          enviado_por?: string | null
          id?: string
          leido?: boolean
          leido_at?: string | null
          organization_id?: string
          patient_id?: string
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_paciente_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_paciente_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_paciente_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_charges: {
        Row: {
          admission_id: string | null
          amount: number
          anulado_motivo: string | null
          cash_movement_id: string | null
          category: string | null
          charged_at: string
          consultation_id: string | null
          created_by: string | null
          currency: string
          description: string
          er_visit_id: string | null
          id: string
          organization_id: string
          patient_id: string | null
          price_item_id: string | null
          quantity: number
          source_id: string | null
          source_type: string | null
          status: string
          unit_price: number
          validated_at: string | null
          validated_by: string | null
        }
        Insert: {
          admission_id?: string | null
          amount?: number
          anulado_motivo?: string | null
          cash_movement_id?: string | null
          category?: string | null
          charged_at?: string
          consultation_id?: string | null
          created_by?: string | null
          currency?: string
          description: string
          er_visit_id?: string | null
          id?: string
          organization_id: string
          patient_id?: string | null
          price_item_id?: string | null
          quantity?: number
          source_id?: string | null
          source_type?: string | null
          status?: string
          unit_price?: number
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          admission_id?: string | null
          amount?: number
          anulado_motivo?: string | null
          cash_movement_id?: string | null
          category?: string | null
          charged_at?: string
          consultation_id?: string | null
          created_by?: string | null
          currency?: string
          description?: string
          er_visit_id?: string | null
          id?: string
          organization_id?: string
          patient_id?: string | null
          price_item_id?: string | null
          quantity?: number
          source_id?: string | null
          source_type?: string | null
          status?: string
          unit_price?: number
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_charges_admission_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_charges_cash_movement_id_fkey"
            columns: ["cash_movement_id"]
            isOneToOne: false
            referencedRelation: "cash_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_charges_consultation_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_charges_createdby_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_charges_er_visit_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_charges_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_charges_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_movements: {
        Row: {
          amount: number
          amount_usd: number | null
          category: string | null
          concept: string | null
          created_at: string
          currency: string
          exchange_rate: number | null
          id: string
          kind: string
          moved_at: string
          organization_id: string
          patient_id: string | null
          pay_method: string | null
          professional_id: string | null
        }
        Insert: {
          amount?: number
          amount_usd?: number | null
          category?: string | null
          concept?: string | null
          created_at?: string
          currency?: string
          exchange_rate?: number | null
          id?: string
          kind?: string
          moved_at?: string
          organization_id: string
          patient_id?: string | null
          pay_method?: string | null
          professional_id?: string | null
        }
        Update: {
          amount?: number
          amount_usd?: number | null
          category?: string | null
          concept?: string | null
          created_at?: string
          currency?: string
          exchange_rate?: number | null
          id?: string
          kind?: string
          moved_at?: string
          organization_id?: string
          patient_id?: string | null
          pay_method?: string | null
          professional_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          anulado: boolean
          anulado_motivo: string | null
          consultation_id: string | null
          created_at: string
          diagnostico: string | null
          dias_reposo: number | null
          emitido_por: string | null
          firmado_por: string | null
          folio: string
          huella: string | null
          id: string
          issued_at: string
          kind: string
          observaciones: string | null
          organization_id: string
          patient_id: string
          professional_id: string | null
          texto: string
          verificacion: string | null
        }
        Insert: {
          anulado?: boolean
          anulado_motivo?: string | null
          consultation_id?: string | null
          created_at?: string
          diagnostico?: string | null
          dias_reposo?: number | null
          emitido_por?: string | null
          firmado_por?: string | null
          folio: string
          huella?: string | null
          id?: string
          issued_at?: string
          kind: string
          observaciones?: string | null
          organization_id: string
          patient_id: string
          professional_id?: string | null
          texto: string
          verificacion?: string | null
        }
        Update: {
          anulado?: boolean
          anulado_motivo?: string | null
          consultation_id?: string | null
          created_at?: string
          diagnostico?: string | null
          dias_reposo?: number | null
          emitido_por?: string | null
          firmado_por?: string | null
          folio?: string
          huella?: string | null
          id?: string
          issued_at?: string
          kind?: string
          observaciones?: string | null
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
          texto?: string
          verificacion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificates_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_firmado_por_fkey"
            columns: ["firmado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      cie10: {
        Row: {
          busqueda: string | null
          capitulo: string | null
          capitulo_nombre: string | null
          categoria: string | null
          codigo: string
          descripcion: string
          seccion: string | null
          uso: string
        }
        Insert: {
          busqueda?: string | null
          capitulo?: string | null
          capitulo_nombre?: string | null
          categoria?: string | null
          codigo: string
          descripcion: string
          seccion?: string | null
          uso: string
        }
        Update: {
          busqueda?: string | null
          capitulo?: string | null
          capitulo_nombre?: string | null
          categoria?: string | null
          codigo?: string
          descripcion?: string
          seccion?: string | null
          uso?: string
        }
        Relationships: []
      }
      clinical_notes: {
        Row: {
          admission_id: string | null
          content: string
          created_at: string
          er_visit_id: string | null
          id: string
          kind: string
          organization_id: string
          patient_id: string
          professional_id: string | null
        }
        Insert: {
          admission_id?: string | null
          content: string
          created_at?: string
          er_visit_id?: string | null
          id?: string
          kind: string
          organization_id: string
          patient_id: string
          professional_id?: string | null
        }
        Update: {
          admission_id?: string | null
          content?: string
          created_at?: string
          er_visit_id?: string | null
          id?: string
          kind?: string
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinical_notes_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      consentimientos_paciente: {
        Row: {
          account_id: string | null
          alcance: string
          created_at: string
          documento: string | null
          fecha_firma: string
          firmado_por: string
          id: string
          medio: string
          organization_id: string
          parentesco: string | null
          patient_id: string
          patient_link_id: string | null
          registrado_por: string | null
          revocado_at: string | null
          revocado_motivo: string | null
          revocado_por: string | null
          version: string
          vigente: boolean
        }
        Insert: {
          account_id?: string | null
          alcance?: string
          created_at?: string
          documento?: string | null
          fecha_firma: string
          firmado_por: string
          id?: string
          medio: string
          organization_id: string
          parentesco?: string | null
          patient_id: string
          patient_link_id?: string | null
          registrado_por?: string | null
          revocado_at?: string | null
          revocado_motivo?: string | null
          revocado_por?: string | null
          version: string
          vigente?: boolean
        }
        Update: {
          account_id?: string | null
          alcance?: string
          created_at?: string
          documento?: string | null
          fecha_firma?: string
          firmado_por?: string
          id?: string
          medio?: string
          organization_id?: string
          parentesco?: string | null
          patient_id?: string
          patient_link_id?: string | null
          registrado_por?: string | null
          revocado_at?: string | null
          revocado_motivo?: string | null
          revocado_por?: string | null
          version?: string
          vigente?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "consentimientos_paciente_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consentimientos_paciente_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consentimientos_paciente_patient_link_id_fkey"
            columns: ["patient_link_id"]
            isOneToOne: false
            referencedRelation: "patient_links"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          anamnesis: string | null
          appointment_id: string | null
          blood_pressure: string | null
          consulted_at: string
          created_at: string
          diagnosis: string | null
          external_id: string | null
          heart_rate: number | null
          height_cm: number | null
          id: string
          indications: string | null
          organization_id: string
          patient_id: string
          physical_exam: string | null
          professional_id: string | null
          reason: string | null
          temperature_c: number | null
          weight_kg: number | null
        }
        Insert: {
          anamnesis?: string | null
          appointment_id?: string | null
          blood_pressure?: string | null
          consulted_at?: string
          created_at?: string
          diagnosis?: string | null
          external_id?: string | null
          heart_rate?: number | null
          height_cm?: number | null
          id?: string
          indications?: string | null
          organization_id: string
          patient_id: string
          physical_exam?: string | null
          professional_id?: string | null
          reason?: string | null
          temperature_c?: number | null
          weight_kg?: number | null
        }
        Update: {
          anamnesis?: string | null
          appointment_id?: string | null
          blood_pressure?: string | null
          consulted_at?: string
          created_at?: string
          diagnosis?: string | null
          external_id?: string | null
          heart_rate?: number | null
          height_cm?: number | null
          id?: string
          indications?: string | null
          organization_id?: string
          patient_id?: string
          physical_exam?: string | null
          professional_id?: string | null
          reason?: string | null
          temperature_c?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consultations_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      control_examenes: {
        Row: {
          abierto_at: string | null
          cerrado_at: string | null
          cerrado_por: string | null
          cierra_auto_at: string | null
          cierre_motivo: string | null
          created_at: string
          elegido_at: string | null
          estado: string
          exam_order_id: string
          id: string
          modalidad: string | null
          organization_id: string
          patient_id: string
          primera_respuesta_at: string | null
          professional_id: string
          vence_at: string
        }
        Insert: {
          abierto_at?: string | null
          cerrado_at?: string | null
          cerrado_por?: string | null
          cierra_auto_at?: string | null
          cierre_motivo?: string | null
          created_at?: string
          elegido_at?: string | null
          estado?: string
          exam_order_id: string
          id?: string
          modalidad?: string | null
          organization_id: string
          patient_id: string
          primera_respuesta_at?: string | null
          professional_id: string
          vence_at?: string
        }
        Update: {
          abierto_at?: string | null
          cerrado_at?: string | null
          cerrado_por?: string | null
          cierra_auto_at?: string | null
          cierre_motivo?: string | null
          created_at?: string
          elegido_at?: string | null
          estado?: string
          exam_order_id?: string
          id?: string
          modalidad?: string | null
          organization_id?: string
          patient_id?: string
          primera_respuesta_at?: string | null
          professional_id?: string
          vence_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "control_examenes_exam_order_id_fkey"
            columns: ["exam_order_id"]
            isOneToOne: true
            referencedRelation: "exam_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_examenes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_examenes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_examenes_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      convenios: {
        Row: {
          activo: boolean
          nota: string | null
          organization_id: string
          prevision: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          nota?: string | null
          organization_id: string
          prevision: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          nota?: string | null
          organization_id?: string
          prevision?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "convenios_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_prevision_fkey"
            columns: ["prevision"]
            isOneToOne: false
            referencedRelation: "previsiones"
            referencedColumns: ["codigo"]
          },
        ]
      }
      countries: {
        Row: {
          active: boolean
          code: string
          currency_code: string
          currency_symbol: string
          date_format: string
          doc_hint: string | null
          doc_label: string
          license_label: string
          name: string
          notes: string | null
          phone_prefix: string
          retencion_anios: number
          timezone: string
        }
        Insert: {
          active?: boolean
          code: string
          currency_code: string
          currency_symbol: string
          date_format?: string
          doc_hint?: string | null
          doc_label: string
          license_label: string
          name: string
          notes?: string | null
          phone_prefix: string
          retencion_anios?: number
          timezone: string
        }
        Update: {
          active?: boolean
          code?: string
          currency_code?: string
          currency_symbol?: string
          date_format?: string
          doc_hint?: string | null
          doc_label?: string
          license_label?: string
          name?: string
          notes?: string | null
          phone_prefix?: string
          retencion_anios?: number
          timezone?: string
        }
        Relationships: []
      }
      cuentas_cobro: {
        Row: {
          activa: boolean
          created_at: string
          datos: Json
          id: string
          instrucciones: string | null
          metodo: string
          moneda: string
          organization_id: string | null
          titular: string
        }
        Insert: {
          activa?: boolean
          created_at?: string
          datos: Json
          id?: string
          instrucciones?: string | null
          metodo: string
          moneda: string
          organization_id?: string | null
          titular: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          datos?: Json
          id?: string
          instrucciones?: string | null
          metodo?: string
          moneda?: string
          organization_id?: string | null
          titular?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuentas_cobro_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnosticos: {
        Row: {
          admission_id: string | null
          codigo: string
          codigo_escrito: string | null
          consultation_id: string | null
          created_at: string
          descripcion: string
          er_visit_id: string | null
          fecha: string
          id: string
          orden: number
          organization_id: string
          origen: string
          patient_id: string
          principal: boolean
          professional_id: string | null
          sistema: string
          texto_escrito: string | null
        }
        Insert: {
          admission_id?: string | null
          codigo: string
          codigo_escrito?: string | null
          consultation_id?: string | null
          created_at?: string
          descripcion: string
          er_visit_id?: string | null
          fecha: string
          id?: string
          orden: number
          organization_id: string
          origen: string
          patient_id: string
          principal?: boolean
          professional_id?: string | null
          sistema: string
          texto_escrito?: string | null
        }
        Update: {
          admission_id?: string | null
          codigo?: string
          codigo_escrito?: string | null
          consultation_id?: string | null
          created_at?: string
          descripcion?: string
          er_visit_id?: string | null
          fecha?: string
          id?: string
          orden?: number
          organization_id?: string
          origen?: string
          patient_id?: string
          principal?: boolean
          professional_id?: string | null
          sistema?: string
          texto_escrito?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diagnosticos_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      directorio_vistas: {
        Row: {
          cuando: string
          id: number
          professional_id: string
          que: string
        }
        Insert: {
          cuando?: string
          id?: number
          professional_id: string
          que: string
        }
        Update: {
          cuando?: string
          id?: number
          professional_id?: string
          que?: string
        }
        Relationships: [
          {
            foreignKeyName: "directorio_vistas_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      doctoralia_agendas: {
        Row: {
          address_id: string
          created_at: string
          doctor_id: string
          estado: string
          id: string
          organization_id: string
          professional_id: string
          publicar: boolean
          ultima_sync: string | null
          ultimo_error: string | null
        }
        Insert: {
          address_id: string
          created_at?: string
          doctor_id: string
          estado?: string
          id?: string
          organization_id: string
          professional_id: string
          publicar?: boolean
          ultima_sync?: string | null
          ultimo_error?: string | null
        }
        Update: {
          address_id?: string
          created_at?: string
          doctor_id?: string
          estado?: string
          id?: string
          organization_id?: string
          professional_id?: string
          publicar?: boolean
          ultima_sync?: string | null
          ultimo_error?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctoralia_agendas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctoralia_agendas_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      doctoralia_citas: {
        Row: {
          agenda_id: string
          appointment_id: string | null
          booking_id: string
          estado: string
          id: string
          origen: string
          sincronizada_el: string
        }
        Insert: {
          agenda_id: string
          appointment_id?: string | null
          booking_id: string
          estado?: string
          id?: string
          origen: string
          sincronizada_el?: string
        }
        Update: {
          agenda_id?: string
          appointment_id?: string | null
          booking_id?: string
          estado?: string
          id?: string
          origen?: string
          sincronizada_el?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctoralia_citas_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "doctoralia_agendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctoralia_citas_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      doctoralia_cuentas: {
        Row: {
          activa: boolean
          autorizada_el: string | null
          conectada_el: string | null
          created_at: string
          dominio: string
          facility_id: string
          nota: string | null
          organization_id: string
        }
        Insert: {
          activa?: boolean
          autorizada_el?: string | null
          conectada_el?: string | null
          created_at?: string
          dominio?: string
          facility_id: string
          nota?: string | null
          organization_id: string
        }
        Update: {
          activa?: boolean
          autorizada_el?: string | null
          conectada_el?: string | null
          created_at?: string
          dominio?: string
          facility_id?: string
          nota?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctoralia_cuentas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      doctoralia_eventos: {
        Row: {
          address_id: string | null
          doctor_id: string | null
          error: string | null
          facility_id: string | null
          huella: string | null
          id: number
          nombre: string
          payload: Json
          procesado_el: string | null
          recibido_el: string
        }
        Insert: {
          address_id?: string | null
          doctor_id?: string | null
          error?: string | null
          facility_id?: string | null
          huella?: string | null
          id?: number
          nombre: string
          payload: Json
          procesado_el?: string | null
          recibido_el?: string
        }
        Update: {
          address_id?: string | null
          doctor_id?: string | null
          error?: string | null
          facility_id?: string | null
          huella?: string | null
          id?: number
          nombre?: string
          payload?: Json
          procesado_el?: string | null
          recibido_el?: string
        }
        Relationships: []
      }
      doctoralia_servicios: {
        Row: {
          address_service_id: string
          agenda_id: string
          created_at: string
          duracion: number
          id: string
          precio: number | null
          price_list_id: string | null
          service_id: string
          visible: boolean
        }
        Insert: {
          address_service_id: string
          agenda_id: string
          created_at?: string
          duracion: number
          id?: string
          precio?: number | null
          price_list_id?: string | null
          service_id: string
          visible?: boolean
        }
        Update: {
          address_service_id?: string
          agenda_id?: string
          created_at?: string
          duracion?: number
          id?: string
          precio?: number | null
          price_list_id?: string | null
          service_id?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "doctoralia_servicios_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "doctoralia_agendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctoralia_servicios_price_list_id_fkey"
            columns: ["price_list_id"]
            isOneToOne: false
            referencedRelation: "price_list"
            referencedColumns: ["id"]
          },
        ]
      }
      drug_interactions: {
        Row: {
          a_class: string
          action: string | null
          b_class: string
          effect: string
          id: string
          severity: string
        }
        Insert: {
          a_class: string
          action?: string | null
          b_class: string
          effect: string
          id?: string
          severity: string
        }
        Update: {
          a_class?: string
          action?: string | null
          b_class?: string
          effect?: string
          id?: string
          severity?: string
        }
        Relationships: []
      }
      er_visits: {
        Row: {
          arrived_at: string
          box: string | null
          care_started_at: string | null
          chief_complaint: string | null
          created_at: string
          diagnosis: string | null
          discharge_instructions: string | null
          disposition: string | null
          finished_at: string | null
          hypothesis: string | null
          id: string
          organization_id: string
          patient_id: string
          professional_id: string | null
          status: string
          triage_level: number | null
          triaged_at: string | null
        }
        Insert: {
          arrived_at?: string
          box?: string | null
          care_started_at?: string | null
          chief_complaint?: string | null
          created_at?: string
          diagnosis?: string | null
          discharge_instructions?: string | null
          disposition?: string | null
          finished_at?: string | null
          hypothesis?: string | null
          id?: string
          organization_id: string
          patient_id: string
          professional_id?: string | null
          status?: string
          triage_level?: number | null
          triaged_at?: string | null
        }
        Update: {
          arrived_at?: string
          box?: string | null
          care_started_at?: string | null
          chief_complaint?: string | null
          created_at?: string
          diagnosis?: string | null
          discharge_instructions?: string | null
          disposition?: string | null
          finished_at?: string | null
          hypothesis?: string | null
          id?: string
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
          status?: string
          triage_level?: number | null
          triaged_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "er_visits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_visits_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      especialidades: {
        Row: {
          activa: boolean
          codigo: string
          icono: string | null
          nombre: string
          nota_tele: string | null
          orden: number
          telemedicina: boolean
        }
        Insert: {
          activa?: boolean
          codigo: string
          icono?: string | null
          nombre: string
          nota_tele?: string | null
          orden?: number
          telemedicina?: boolean
        }
        Update: {
          activa?: boolean
          codigo?: string
          icono?: string | null
          nombre?: string
          nota_tele?: string | null
          orden?: number
          telemedicina?: boolean
        }
        Relationships: []
      }
      estados_ve: {
        Row: {
          capital: string | null
          codigo: string
          nombre: string
          orden: number
        }
        Insert: {
          capital?: string | null
          codigo: string
          nombre: string
          orden?: number
        }
        Update: {
          capital?: string | null
          codigo?: string
          nombre?: string
          orden?: number
        }
        Relationships: []
      }
      exam_orders: {
        Row: {
          admission_id: string | null
          clinical_info: string | null
          consultation_id: string | null
          created_at: string
          er_visit_id: string | null
          id: string
          issued_at: string
          items: Json
          notes: string | null
          organization_id: string
          patient_id: string
          professional_id: string | null
        }
        Insert: {
          admission_id?: string | null
          clinical_info?: string | null
          consultation_id?: string | null
          created_at?: string
          er_visit_id?: string | null
          id?: string
          issued_at?: string
          items?: Json
          notes?: string | null
          organization_id: string
          patient_id: string
          professional_id?: string | null
        }
        Update: {
          admission_id?: string | null
          clinical_info?: string | null
          consultation_id?: string | null
          created_at?: string
          er_visit_id?: string | null
          id?: string
          issued_at?: string
          items?: Json
          notes?: string | null
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_orders_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_orders_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_orders_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_orders_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_packages: {
        Row: {
          created_at: string
          id: string
          items: Json
          name: string
          organization_id: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          items?: Json
          name: string
          organization_id: string
          owner_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: Json
          name?: string
          organization_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_packages_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_results: {
        Row: {
          category: string
          created_at: string
          er_visit_id: string | null
          exam_order_id: string | null
          file_url: string | null
          id: string
          name: string
          organization_id: string
          patient_id: string
          performed_at: string | null
          professional_id: string | null
          report: string | null
          status: string
        }
        Insert: {
          category?: string
          created_at?: string
          er_visit_id?: string | null
          exam_order_id?: string | null
          file_url?: string | null
          id?: string
          name: string
          organization_id: string
          patient_id: string
          performed_at?: string | null
          professional_id?: string | null
          report?: string | null
          status?: string
        }
        Update: {
          category?: string
          created_at?: string
          er_visit_id?: string | null
          exam_order_id?: string | null
          file_url?: string | null
          id?: string
          name?: string
          organization_id?: string
          patient_id?: string
          performed_at?: string | null
          professional_id?: string | null
          report?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_results_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_exam_order_id_fkey"
            columns: ["exam_order_id"]
            isOneToOne: false
            referencedRelation: "exam_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      examen_valores: {
        Row: {
          analito: string
          created_at: string
          estado: string
          exam_result_id: string
          id: string
          orden: number
          organization_id: string
          patient_id: string
          ref_max: number | null
          ref_min: number | null
          unidad: string | null
          valor: string
          valor_num: number | null
        }
        Insert: {
          analito: string
          created_at?: string
          estado: string
          exam_result_id: string
          id?: string
          orden: number
          organization_id: string
          patient_id: string
          ref_max?: number | null
          ref_min?: number | null
          unidad?: string | null
          valor: string
          valor_num?: number | null
        }
        Update: {
          analito?: string
          created_at?: string
          estado?: string
          exam_result_id?: string
          id?: string
          orden?: number
          organization_id?: string
          patient_id?: string
          ref_max?: number | null
          ref_min?: number | null
          unidad?: string | null
          valor?: string
          valor_num?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "examen_valores_exam_result_id_fkey"
            columns: ["exam_result_id"]
            isOneToOne: false
            referencedRelation: "exam_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "examen_valores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "examen_valores_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      fluid_balance: {
        Row: {
          admission_id: string | null
          amount_ml: number | null
          concept: string | null
          created_at: string
          er_visit_id: string | null
          id: string
          kind: string
          measured_at: string
          organization_id: string
          patient_id: string | null
        }
        Insert: {
          admission_id?: string | null
          amount_ml?: number | null
          concept?: string | null
          created_at?: string
          er_visit_id?: string | null
          id?: string
          kind: string
          measured_at?: string
          organization_id: string
          patient_id?: string | null
        }
        Update: {
          admission_id?: string | null
          amount_ml?: number | null
          concept?: string | null
          created_at?: string
          er_visit_id?: string | null
          id?: string
          kind?: string
          measured_at?: string
          organization_id?: string
          patient_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fluid_balance_admission_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fluid_balance_er_visit_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fluid_balance_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fluid_balance_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      horarios_atencion: {
        Row: {
          activo: boolean
          box: string | null
          created_at: string
          dow: number
          hora_desde: string
          hora_hasta: string
          id: string
          organization_id: string
          professional_id: string
          vigente_desde: string
          vigente_hasta: string | null
        }
        Insert: {
          activo?: boolean
          box?: string | null
          created_at?: string
          dow: number
          hora_desde: string
          hora_hasta: string
          id?: string
          organization_id: string
          professional_id: string
          vigente_desde?: string
          vigente_hasta?: string | null
        }
        Update: {
          activo?: boolean
          box?: string | null
          created_at?: string
          dow?: number
          hora_desde?: string
          hora_hasta?: string
          id?: string
          organization_id?: string
          professional_id?: string
          vigente_desde?: string
          vigente_hasta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "horarios_atencion_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horarios_atencion_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      intentos_clave: {
        Row: {
          acerto: boolean
          cuando: string
          id: string
          organization_id: string | null
          user_id: string | null
        }
        Insert: {
          acerto: boolean
          cuando?: string
          id?: string
          organization_id?: string | null
          user_id?: string | null
        }
        Update: {
          acerto?: boolean
          cuando?: string
          id?: string
          organization_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      inventory: {
        Row: {
          activo: boolean
          category: string | null
          created_at: string
          id: string
          med_catalog_id: string | null
          min_quantity: number
          name: string
          notes: string | null
          organization_id: string
          presentacion: string | null
          quantity: number
          unit: string | null
          updated_at: string
        }
        Insert: {
          activo?: boolean
          category?: string | null
          created_at?: string
          id?: string
          med_catalog_id?: string | null
          min_quantity?: number
          name: string
          notes?: string | null
          organization_id: string
          presentacion?: string | null
          quantity?: number
          unit?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          category?: string | null
          created_at?: string
          id?: string
          med_catalog_id?: string | null
          min_quantity?: number
          name?: string
          notes?: string | null
          organization_id?: string
          presentacion?: string | null
          quantity?: number
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_med_catalog_id_fkey"
            columns: ["med_catalog_id"]
            isOneToOne: false
            referencedRelation: "med_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_lots: {
        Row: {
          cantidad: number
          cantidad_inicial: number
          costo_unitario: number | null
          created_at: string
          id: string
          inventory_id: string
          lote: string
          organization_id: string
          proveedor: string | null
          recibido_at: string
          vencimiento: string | null
        }
        Insert: {
          cantidad?: number
          cantidad_inicial?: number
          costo_unitario?: number | null
          created_at?: string
          id?: string
          inventory_id: string
          lote: string
          organization_id: string
          proveedor?: string | null
          recibido_at?: string
          vencimiento?: string | null
        }
        Update: {
          cantidad?: number
          cantidad_inicial?: number
          costo_unitario?: number | null
          created_at?: string
          id?: string
          inventory_id?: string
          lote?: string
          organization_id?: string
          proveedor?: string | null
          recibido_at?: string
          vencimiento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_lots_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_lots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          cantidad: number
          created_at: string
          id: string
          inventory_id: string
          lot_id: string | null
          motivo: string | null
          organization_id: string
          patient_id: string | null
          prescription_id: string | null
          tipo: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          cantidad: number
          created_at?: string
          id?: string
          inventory_id: string
          lot_id?: string | null
          motivo?: string | null
          organization_id: string
          patient_id?: string | null
          prescription_id?: string | null
          tipo: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          cantidad?: number
          created_at?: string
          id?: string
          inventory_id?: string
          lot_id?: string | null
          motivo?: string | null
          organization_id?: string
          patient_id?: string | null
          prescription_id?: string | null
          tipo?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "inventory_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      marcas_clinica: {
        Row: {
          activo: boolean
          color: string | null
          direccion: string | null
          logo_url: string | null
          nombre: string
          organization_id: string
          slug: string
          telefono: string | null
          updated_at: string
        }
        Insert: {
          activo?: boolean
          color?: string | null
          direccion?: string | null
          logo_url?: string | null
          nombre: string
          organization_id: string
          slug: string
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          color?: string | null
          direccion?: string | null
          logo_url?: string | null
          nombre?: string
          organization_id?: string
          slug?: string
          telefono?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marcas_clinica_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      med_catalog: {
        Row: {
          active: boolean
          allergy_class: string | null
          atc: string | null
          category: string | null
          common_dose: string | null
          countries: string[]
          generic: string
          id: string
          notes: string | null
          ped_advertencia: string | null
          ped_contraindicado: boolean
          ped_edad_min_meses: number | null
          ped_max_mg_dia: number | null
          ped_max_mg_kg_dia: number | null
          ped_mg_kg_dosis_max: number | null
          ped_mg_kg_dosis_min: number | null
          ped_tomas_dia: number | null
          pediatric: boolean
          route_default: string | null
          synonyms: string[]
        }
        Insert: {
          active?: boolean
          allergy_class?: string | null
          atc?: string | null
          category?: string | null
          common_dose?: string | null
          countries?: string[]
          generic: string
          id?: string
          notes?: string | null
          ped_advertencia?: string | null
          ped_contraindicado?: boolean
          ped_edad_min_meses?: number | null
          ped_max_mg_dia?: number | null
          ped_max_mg_kg_dia?: number | null
          ped_mg_kg_dosis_max?: number | null
          ped_mg_kg_dosis_min?: number | null
          ped_tomas_dia?: number | null
          pediatric?: boolean
          route_default?: string | null
          synonyms?: string[]
        }
        Update: {
          active?: boolean
          allergy_class?: string | null
          atc?: string | null
          category?: string | null
          common_dose?: string | null
          countries?: string[]
          generic?: string
          id?: string
          notes?: string | null
          ped_advertencia?: string | null
          ped_contraindicado?: boolean
          ped_edad_min_meses?: number | null
          ped_max_mg_dia?: number | null
          ped_max_mg_kg_dia?: number | null
          ped_mg_kg_dosis_max?: number | null
          ped_mg_kg_dosis_min?: number | null
          ped_tomas_dia?: number | null
          pediatric?: boolean
          route_default?: string | null
          synonyms?: string[]
        }
        Relationships: []
      }
      medication_orders: {
        Row: {
          administered_at: string | null
          administered_by: string | null
          admission_id: string | null
          created_at: string
          dose: string | null
          er_visit_id: string | null
          frequency: string | null
          id: string
          medication: string
          notes: string | null
          ordered_at: string
          organization_id: string
          patient_id: string
          professional_id: string | null
          route: string | null
          status: string
        }
        Insert: {
          administered_at?: string | null
          administered_by?: string | null
          admission_id?: string | null
          created_at?: string
          dose?: string | null
          er_visit_id?: string | null
          frequency?: string | null
          id?: string
          medication: string
          notes?: string | null
          ordered_at?: string
          organization_id: string
          patient_id: string
          professional_id?: string | null
          route?: string | null
          status?: string
        }
        Update: {
          administered_at?: string | null
          administered_by?: string | null
          admission_id?: string | null
          created_at?: string
          dose?: string | null
          er_visit_id?: string | null
          frequency?: string | null
          id?: string
          medication?: string
          notes?: string | null
          ordered_at?: string
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
          route?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "medication_orders_administered_by_fkey"
            columns: ["administered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_orders_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_orders_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_orders_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      membresia_avisos: {
        Row: {
          created_at: string
          id: string
          membresia_id: string
          tipo: string
        }
        Insert: {
          created_at?: string
          id?: string
          membresia_id: string
          tipo: string
        }
        Update: {
          created_at?: string
          id?: string
          membresia_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "membresia_avisos_membresia_id_fkey"
            columns: ["membresia_id"]
            isOneToOne: false
            referencedRelation: "membresias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresia_avisos_membresia_id_fkey"
            columns: ["membresia_id"]
            isOneToOne: false
            referencedRelation: "patient_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      membresias: {
        Row: {
          account_id: string | null
          created_at: string
          created_by: string | null
          estado: string
          fin: string | null
          id: string
          inicio: string
          nota: string | null
          organization_id: string | null
          origen: string
          pago_id: string | null
          plan: string
          professional_id: string | null
          renovacion: string
          titular_tipo: string
        }
        Insert: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          estado?: string
          fin?: string | null
          id?: string
          inicio: string
          nota?: string | null
          organization_id?: string | null
          origen: string
          pago_id?: string | null
          plan: string
          professional_id?: string | null
          renovacion?: string
          titular_tipo: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          estado?: string
          fin?: string | null
          id?: string
          inicio?: string
          nota?: string | null
          organization_id?: string | null
          origen?: string
          pago_id?: string | null
          plan?: string
          professional_id?: string | null
          renovacion?: string
          titular_tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "membresias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "patient_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresias_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresias_pago_id_fkey"
            columns: ["pago_id"]
            isOneToOne: true
            referencedRelation: "pagos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresias_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      note_templates: {
        Row: {
          content: string
          created_at: string | null
          id: string
          kind: string
          name: string
          organization_id: string | null
          owner_id: string
        }
        Insert: {
          content?: string
          created_at?: string | null
          id?: string
          kind?: string
          name: string
          organization_id?: string | null
          owner_id?: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          kind?: string
          name?: string
          organization_id?: string | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "note_templates_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones_salientes: {
        Row: {
          canal: string
          created_at: string
          destinatario_id: string
          destinatario_tipo: string
          enviado_at: string | null
          error: string | null
          estado: string
          estado_entrega: string | null
          estado_entrega_at: string | null
          id: string
          intentos: number
          organization_id: string
          plantilla: string
          proveedor_mensaje_id: string | null
          proximo_intento_at: string | null
          telefono_destino: string | null
          variables: Json
        }
        Insert: {
          canal?: string
          created_at?: string
          destinatario_id: string
          destinatario_tipo: string
          enviado_at?: string | null
          error?: string | null
          estado?: string
          estado_entrega?: string | null
          estado_entrega_at?: string | null
          id?: string
          intentos?: number
          organization_id: string
          plantilla: string
          proveedor_mensaje_id?: string | null
          proximo_intento_at?: string | null
          telefono_destino?: string | null
          variables?: Json
        }
        Update: {
          canal?: string
          created_at?: string
          destinatario_id?: string
          destinatario_tipo?: string
          enviado_at?: string | null
          error?: string | null
          estado?: string
          estado_entrega?: string | null
          estado_entrega_at?: string | null
          id?: string
          intentos?: number
          organization_id?: string
          plantilla?: string
          proveedor_mensaje_id?: string | null
          proximo_intento_at?: string | null
          telefono_destino?: string | null
          variables?: Json
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_salientes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nursing_catheters: {
        Row: {
          admission_id: string | null
          catheter_type: string
          created_at: string
          er_visit_id: string | null
          id: string
          installed_at: string | null
          location: string | null
          notes: string | null
          organization_id: string
          patient_id: string | null
          removed_at: string | null
        }
        Insert: {
          admission_id?: string | null
          catheter_type: string
          created_at?: string
          er_visit_id?: string | null
          id?: string
          installed_at?: string | null
          location?: string | null
          notes?: string | null
          organization_id: string
          patient_id?: string | null
          removed_at?: string | null
        }
        Update: {
          admission_id?: string | null
          catheter_type?: string
          created_at?: string
          er_visit_id?: string | null
          id?: string
          installed_at?: string | null
          location?: string | null
          notes?: string | null
          organization_id?: string
          patient_id?: string | null
          removed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nursing_catheters_admission_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_catheters_er_visit_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_catheters_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_catheters_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      nursing_scales: {
        Row: {
          admission_id: string | null
          created_at: string
          detail: Json | null
          er_visit_id: string | null
          id: string
          measured_at: string
          organization_id: string
          patient_id: string | null
          risk_level: string | null
          scale: string
          score: number | null
        }
        Insert: {
          admission_id?: string | null
          created_at?: string
          detail?: Json | null
          er_visit_id?: string | null
          id?: string
          measured_at?: string
          organization_id: string
          patient_id?: string | null
          risk_level?: string | null
          scale: string
          score?: number | null
        }
        Update: {
          admission_id?: string | null
          created_at?: string
          detail?: Json | null
          er_visit_id?: string | null
          id?: string
          measured_at?: string
          organization_id?: string
          patient_id?: string | null
          risk_level?: string | null
          scale?: string
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nursing_scales_admission_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_scales_er_visit_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_scales_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_scales_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      opiniones: {
        Row: {
          account_id: string
          appointment_id: string | null
          created_at: string
          estado: string
          id: string
          moderada_at: string | null
          moderada_por: string | null
          oculta_motivo: string | null
          organization_id: string
          patient_id: string | null
          professional_id: string
          puntaje: number
          respondida_at: string | null
          respuesta: string | null
          texto: string | null
        }
        Insert: {
          account_id: string
          appointment_id?: string | null
          created_at?: string
          estado?: string
          id?: string
          moderada_at?: string | null
          moderada_por?: string | null
          oculta_motivo?: string | null
          organization_id: string
          patient_id?: string | null
          professional_id: string
          puntaje: number
          respondida_at?: string | null
          respuesta?: string | null
          texto?: string | null
        }
        Update: {
          account_id?: string
          appointment_id?: string | null
          created_at?: string
          estado?: string
          id?: string
          moderada_at?: string | null
          moderada_por?: string | null
          oculta_motivo?: string | null
          organization_id?: string
          patient_id?: string | null
          professional_id?: string
          puntaje?: number
          respondida_at?: string | null
          respuesta?: string | null
          texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opiniones_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opiniones_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opiniones_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opiniones_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          acuerdo_cargo: string | null
          acuerdo_documento: string | null
          acuerdo_fecha: string | null
          acuerdo_firmado: boolean
          acuerdo_firmante: string | null
          acuerdo_registrado_at: string | null
          acuerdo_registrado_por: string | null
          acuerdo_version: string | null
          address: string | null
          admin_pin: string | null
          city: string | null
          country_code: string
          created_at: string
          estado: string | null
          id: string
          in_network: boolean | null
          is_solo_doctor: boolean | null
          join_code: string | null
          membership: string | null
          name: string
          network_contact_email: string | null
          network_requested_at: string | null
          network_source: string | null
          network_status: string
          phone: string | null
          rif: string | null
          secretaria_ve_caja: boolean
          ultimo_respaldo: string | null
          ultimo_respaldo_completo: boolean | null
          ultimo_respaldo_por: string | null
          ultimo_respaldo_registros: number | null
          usd_rate: number | null
        }
        Insert: {
          acuerdo_cargo?: string | null
          acuerdo_documento?: string | null
          acuerdo_fecha?: string | null
          acuerdo_firmado?: boolean
          acuerdo_firmante?: string | null
          acuerdo_registrado_at?: string | null
          acuerdo_registrado_por?: string | null
          acuerdo_version?: string | null
          address?: string | null
          admin_pin?: string | null
          city?: string | null
          country_code?: string
          created_at?: string
          estado?: string | null
          id?: string
          in_network?: boolean | null
          is_solo_doctor?: boolean | null
          join_code?: string | null
          membership?: string | null
          name: string
          network_contact_email?: string | null
          network_requested_at?: string | null
          network_source?: string | null
          network_status?: string
          phone?: string | null
          rif?: string | null
          secretaria_ve_caja?: boolean
          ultimo_respaldo?: string | null
          ultimo_respaldo_completo?: boolean | null
          ultimo_respaldo_por?: string | null
          ultimo_respaldo_registros?: number | null
          usd_rate?: number | null
        }
        Update: {
          acuerdo_cargo?: string | null
          acuerdo_documento?: string | null
          acuerdo_fecha?: string | null
          acuerdo_firmado?: boolean
          acuerdo_firmante?: string | null
          acuerdo_registrado_at?: string | null
          acuerdo_registrado_por?: string | null
          acuerdo_version?: string | null
          address?: string | null
          admin_pin?: string | null
          city?: string | null
          country_code?: string
          created_at?: string
          estado?: string | null
          id?: string
          in_network?: boolean | null
          is_solo_doctor?: boolean | null
          join_code?: string | null
          membership?: string | null
          name?: string
          network_contact_email?: string | null
          network_requested_at?: string | null
          network_source?: string | null
          network_status?: string
          phone?: string | null
          rif?: string | null
          secretaria_ve_caja?: boolean
          ultimo_respaldo?: string | null
          ultimo_respaldo_completo?: boolean | null
          ultimo_respaldo_por?: string | null
          ultimo_respaldo_registros?: number | null
          usd_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_country_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "organizations_estado_fkey"
            columns: ["estado"]
            isOneToOne: false
            referencedRelation: "estados_ve"
            referencedColumns: ["codigo"]
          },
        ]
      }
      pagos: {
        Row: {
          account_id: string | null
          appointment_id: string | null
          clave_idempotencia: string | null
          comprobante_url: string | null
          concepto: string
          confirmado_at: string | null
          confirmado_por: string | null
          created_at: string
          cuenta_cobro_id: string | null
          estado: string
          id: string
          iniciado_at: string | null
          metodo: string | null
          moneda: string
          moneda_base: string | null
          monto: number
          monto_base: number | null
          monto_declarado: number | null
          motivo_rechazo: string | null
          nota: string | null
          organization_id: string | null
          plan: string | null
          professional_id: string | null
          proveedor: string
          proveedor_orden: string | null
          proveedor_respuesta: Json | null
          proveedor_token: string | null
          referencia: string | null
          revisado_at: string | null
          revisado_por: string | null
          tasa: number | null
          tasa_fecha: string | null
          tasa_fuente: string | null
        }
        Insert: {
          account_id?: string | null
          appointment_id?: string | null
          clave_idempotencia?: string | null
          comprobante_url?: string | null
          concepto: string
          confirmado_at?: string | null
          confirmado_por?: string | null
          created_at?: string
          cuenta_cobro_id?: string | null
          estado?: string
          id?: string
          iniciado_at?: string | null
          metodo?: string | null
          moneda: string
          moneda_base?: string | null
          monto: number
          monto_base?: number | null
          monto_declarado?: number | null
          motivo_rechazo?: string | null
          nota?: string | null
          organization_id?: string | null
          plan?: string | null
          professional_id?: string | null
          proveedor?: string
          proveedor_orden?: string | null
          proveedor_respuesta?: Json | null
          proveedor_token?: string | null
          referencia?: string | null
          revisado_at?: string | null
          revisado_por?: string | null
          tasa?: number | null
          tasa_fecha?: string | null
          tasa_fuente?: string | null
        }
        Update: {
          account_id?: string | null
          appointment_id?: string | null
          clave_idempotencia?: string | null
          comprobante_url?: string | null
          concepto?: string
          confirmado_at?: string | null
          confirmado_por?: string | null
          created_at?: string
          cuenta_cobro_id?: string | null
          estado?: string
          id?: string
          iniciado_at?: string | null
          metodo?: string | null
          moneda?: string
          moneda_base?: string | null
          monto?: number
          monto_base?: number | null
          monto_declarado?: number | null
          motivo_rechazo?: string | null
          nota?: string | null
          organization_id?: string | null
          plan?: string | null
          professional_id?: string | null
          proveedor?: string
          proveedor_orden?: string | null
          proveedor_respuesta?: Json | null
          proveedor_token?: string | null
          referencia?: string | null
          revisado_at?: string | null
          revisado_por?: string | null
          tasa?: number | null
          tasa_fecha?: string | null
          tasa_fuente?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "patient_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_cuenta_cobro_id_fkey"
            columns: ["cuenta_cobro_id"]
            isOneToOne: false
            referencedRelation: "cuentas_cobro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      pagos_eventos: {
        Row: {
          created_at: string
          estado: string | null
          evento_id: string
          id: string
          pago_id: string | null
          payload: Json | null
          proveedor: string
          resultado: Json | null
          token: string | null
        }
        Insert: {
          created_at?: string
          estado?: string | null
          evento_id: string
          id?: string
          pago_id?: string | null
          payload?: Json | null
          proveedor: string
          resultado?: Json | null
          token?: string | null
        }
        Update: {
          created_at?: string
          estado?: string | null
          evento_id?: string
          id?: string
          pago_id?: string | null
          payload?: Json | null
          proveedor?: string
          resultado?: Json | null
          token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_eventos_pago_id_fkey"
            columns: ["pago_id"]
            isOneToOne: false
            referencedRelation: "pagos"
            referencedColumns: ["id"]
          },
        ]
      }
      pasarelas: {
        Row: {
          activa: boolean
          monedas: string[]
          nombre: string
          nota: string | null
          proveedor: string
        }
        Insert: {
          activa?: boolean
          monedas: string[]
          nombre: string
          nota?: string | null
          proveedor: string
        }
        Update: {
          activa?: boolean
          monedas?: string[]
          nombre?: string
          nota?: string | null
          proveedor?: string
        }
        Relationships: []
      }
      patient_accounts: {
        Row: {
          birthdate: string | null
          created_at: string
          document: string
          email: string | null
          full_name: string | null
          id: string
          marketing_fecha: string | null
          marketing_ok: boolean
          marketing_origen: string | null
          marketing_revocado_at: string | null
          phone: string | null
          prevision: string | null
        }
        Insert: {
          birthdate?: string | null
          created_at?: string
          document: string
          email?: string | null
          full_name?: string | null
          id: string
          marketing_fecha?: string | null
          marketing_ok?: boolean
          marketing_origen?: string | null
          marketing_revocado_at?: string | null
          phone?: string | null
          prevision?: string | null
        }
        Update: {
          birthdate?: string | null
          created_at?: string
          document?: string
          email?: string | null
          full_name?: string | null
          id?: string
          marketing_fecha?: string | null
          marketing_ok?: boolean
          marketing_origen?: string | null
          marketing_revocado_at?: string | null
          phone?: string | null
          prevision?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_accounts_prevision_fkey"
            columns: ["prevision"]
            isOneToOne: false
            referencedRelation: "previsiones"
            referencedColumns: ["codigo"]
          },
        ]
      }
      patient_antecedents: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: string
          observations: string | null
          organization_id: string
          patient_id: string
          title: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          observations?: string | null
          organization_id: string
          patient_id: string
          title?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          observations?: string | null
          organization_id?: string
          patient_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_antecedents_createdby_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_antecedents_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_antecedents_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_links: {
        Row: {
          account_id: string
          decided_at: string | null
          decided_by: string | null
          history_access: boolean
          id: string
          identidad_verificada: boolean
          organization_id: string
          patient_id: string
          requested_at: string
          status: string
          verificacion_nota: string | null
        }
        Insert: {
          account_id: string
          decided_at?: string | null
          decided_by?: string | null
          history_access?: boolean
          id?: string
          identidad_verificada?: boolean
          organization_id: string
          patient_id: string
          requested_at?: string
          status?: string
          verificacion_nota?: string | null
        }
        Update: {
          account_id?: string
          decided_at?: string | null
          decided_by?: string | null
          history_access?: boolean
          id?: string
          identidad_verificada?: boolean
          organization_id?: string
          patient_id?: string
          requested_at?: string
          status?: string
          verificacion_nota?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_links_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "patient_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_links_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_messages: {
        Row: {
          alcance: string | null
          body: string
          control_id: string | null
          created_at: string | null
          exam_order_id: string | null
          exam_result_id: string | null
          id: string
          organization_id: string | null
          patient_id: string | null
          professional_id: string | null
          read: boolean | null
          sender: string
        }
        Insert: {
          alcance?: string | null
          body: string
          control_id?: string | null
          created_at?: string | null
          exam_order_id?: string | null
          exam_result_id?: string | null
          id?: string
          organization_id?: string | null
          patient_id?: string | null
          professional_id?: string | null
          read?: boolean | null
          sender: string
        }
        Update: {
          alcance?: string | null
          body?: string
          control_id?: string | null
          created_at?: string | null
          exam_order_id?: string | null
          exam_result_id?: string | null
          id?: string
          organization_id?: string | null
          patient_id?: string | null
          professional_id?: string | null
          read?: boolean | null
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_messages_control_id_fkey"
            columns: ["control_id"]
            isOneToOne: false
            referencedRelation: "control_examenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_messages_exam_order_id_fkey"
            columns: ["exam_order_id"]
            isOneToOne: false
            referencedRelation: "exam_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_messages_exam_result_id_fkey"
            columns: ["exam_result_id"]
            isOneToOne: false
            referencedRelation: "exam_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_messages_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_messages_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_plans_hasta_2026_10_22: {
        Row: {
          account_id: string
          activo: boolean
          created_at: string
          desde: string
          hasta: string | null
          id: string
          nota: string | null
          plan: string
        }
        Insert: {
          account_id: string
          activo?: boolean
          created_at?: string
          desde?: string
          hasta?: string | null
          id?: string
          nota?: string | null
          plan: string
        }
        Update: {
          account_id?: string
          activo?: boolean
          created_at?: string
          desde?: string
          hasta?: string | null
          id?: string
          nota?: string | null
          plan?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_plans_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "patient_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_requests: {
        Row: {
          created_at: string | null
          detail: string | null
          id: string
          kind: string
          organization_id: string | null
          patient_id: string | null
          professional_id: string | null
          status: string
        }
        Insert: {
          created_at?: string | null
          detail?: string | null
          id?: string
          kind: string
          organization_id?: string | null
          patient_id?: string | null
          professional_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string | null
          detail?: string | null
          id?: string
          kind?: string
          organization_id?: string | null
          patient_id?: string | null
          professional_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_requests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_requests_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          birthdate: string | null
          blood_type: string | null
          created_at: string
          document: string | null
          document_type: string | null
          email: string | null
          id: string
          insurance: string | null
          medical_history: string | null
          name: string
          notes: string | null
          organization_id: string
          phone: string | null
          portal_history_access: boolean | null
          sex: string | null
        }
        Insert: {
          address?: string | null
          allergies?: string | null
          birthdate?: string | null
          blood_type?: string | null
          created_at?: string
          document?: string | null
          document_type?: string | null
          email?: string | null
          id?: string
          insurance?: string | null
          medical_history?: string | null
          name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          portal_history_access?: boolean | null
          sex?: string | null
        }
        Update: {
          address?: string | null
          allergies?: string | null
          birthdate?: string | null
          blood_type?: string | null
          created_at?: string
          document?: string | null
          document_type?: string | null
          email?: string | null
          id?: string
          insurance?: string | null
          medical_history?: string | null
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          portal_history_access?: boolean | null
          sex?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      permisos: {
        Row: {
          clave: string
          descripcion: string
          grupo: string
          nombre: string
          orden: number
        }
        Insert: {
          clave: string
          descripcion?: string
          grupo: string
          nombre: string
          orden?: number
        }
        Update: {
          clave?: string
          descripcion?: string
          grupo?: string
          nombre?: string
          orden?: number
        }
        Relationships: []
      }
      plan_atenciones: {
        Row: {
          account_id: string
          created_at: string
          estado: string
          id: string
          liquidada_at: string | null
          moneda: string
          nota: string | null
          organization_id: string
          patient_id: string | null
          plan: string
          professional_id: string
          tarifa: number
        }
        Insert: {
          account_id: string
          created_at?: string
          estado?: string
          id?: string
          liquidada_at?: string | null
          moneda: string
          nota?: string | null
          organization_id: string
          patient_id?: string | null
          plan: string
          professional_id: string
          tarifa: number
        }
        Update: {
          account_id?: string
          created_at?: string
          estado?: string
          id?: string
          liquidada_at?: string | null
          moneda?: string
          nota?: string | null
          organization_id?: string
          patient_id?: string | null
          plan?: string
          professional_id?: string
          tarifa?: number
        }
        Relationships: [
          {
            foreignKeyName: "plan_atenciones_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "patient_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_atenciones_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_atenciones_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_atenciones_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      planes_paciente: {
        Row: {
          activo: boolean
          codigo: string
          descripcion: string
          dias: number
          moneda: string
          nombre: string
          precio: number
        }
        Insert: {
          activo?: boolean
          codigo: string
          descripcion: string
          dias?: number
          moneda: string
          nombre: string
          precio: number
        }
        Update: {
          activo?: boolean
          codigo?: string
          descripcion?: string
          dias?: number
          moneda?: string
          nombre?: string
          precio?: number
        }
        Relationships: []
      }
      planes_profesional: {
        Row: {
          activo: boolean
          codigo: string
          descripcion: string
          dias: number
          moneda: string
          nombre: string
          precio: number
        }
        Insert: {
          activo?: boolean
          codigo: string
          descripcion: string
          dias?: number
          moneda: string
          nombre: string
          precio: number
        }
        Update: {
          activo?: boolean
          codigo?: string
          descripcion?: string
          dias?: number
          moneda?: string
          nombre?: string
          precio?: number
        }
        Relationships: []
      }
      plataforma_admins: {
        Row: {
          creado_at: string
          nota: string | null
          user_id: string
        }
        Insert: {
          creado_at?: string
          nota?: string | null
          user_id: string
        }
        Update: {
          creado_at?: string
          nota?: string | null
          user_id?: string
        }
        Relationships: []
      }
      prescriptions: {
        Row: {
          admission_id: string | null
          consultation_id: string | null
          created_at: string
          er_visit_id: string | null
          id: string
          issued_at: string
          items: Json
          notes: string | null
          organization_id: string
          patient_id: string
          professional_id: string | null
        }
        Insert: {
          admission_id?: string | null
          consultation_id?: string | null
          created_at?: string
          er_visit_id?: string | null
          id?: string
          issued_at?: string
          items?: Json
          notes?: string | null
          organization_id: string
          patient_id: string
          professional_id?: string | null
        }
        Update: {
          admission_id?: string | null
          consultation_id?: string | null
          created_at?: string
          er_visit_id?: string | null
          id?: string
          issued_at?: string
          items?: Json
          notes?: string | null
          organization_id?: string
          patient_id?: string
          professional_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      previsiones: {
        Row: {
          activa: boolean
          codigo: string
          country_code: string | null
          nombre: string
          orden: number
          tipo: string
        }
        Insert: {
          activa?: boolean
          codigo: string
          country_code?: string | null
          nombre: string
          orden?: number
          tipo: string
        }
        Update: {
          activa?: boolean
          codigo?: string
          country_code?: string | null
          nombre?: string
          orden?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "previsiones_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      price_list: {
        Row: {
          active: boolean
          category: string
          code: string | null
          created_at: string
          currency: string
          id: string
          name: string
          organization_id: string
          price: number
        }
        Insert: {
          active?: boolean
          category: string
          code?: string | null
          created_at?: string
          currency?: string
          id?: string
          name: string
          organization_id: string
          price?: number
        }
        Update: {
          active?: boolean
          category?: string
          code?: string | null
          created_at?: string
          currency?: string
          id?: string
          name?: string
          organization_id?: string
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "price_list_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      professionals: {
        Row: {
          acepta_consultas_red: boolean
          anios_experiencia: number | null
          bio: string | null
          city: string | null
          color: string
          created_at: string
          email: string | null
          en_directorio: boolean
          estado: string | null
          experiencia: Json
          formacion: Json | null
          foto_url: string | null
          galeria: Json
          id: string
          idiomas: string[] | null
          license: string | null
          moneda: string | null
          name: string
          organization_id: string
          phone: string | null
          plan: string
          plan_desde: string | null
          plan_hasta: string | null
          precio_consulta: number | null
          registro_publico: string | null
          reservable_api: boolean
          slot_minutes: number | null
          specialty: string | null
          tarifa_plan: number | null
          tarifa_plan_acordada_at: string | null
          tarifa_plan_acordada_por: string | null
          tarifa_plan_moneda: string | null
          telemedicine: boolean | null
        }
        Insert: {
          acepta_consultas_red?: boolean
          anios_experiencia?: number | null
          bio?: string | null
          city?: string | null
          color?: string
          created_at?: string
          email?: string | null
          en_directorio?: boolean
          estado?: string | null
          experiencia?: Json
          formacion?: Json | null
          foto_url?: string | null
          galeria?: Json
          id?: string
          idiomas?: string[] | null
          license?: string | null
          moneda?: string | null
          name: string
          organization_id: string
          phone?: string | null
          plan?: string
          plan_desde?: string | null
          plan_hasta?: string | null
          precio_consulta?: number | null
          registro_publico?: string | null
          reservable_api?: boolean
          slot_minutes?: number | null
          specialty?: string | null
          tarifa_plan?: number | null
          tarifa_plan_acordada_at?: string | null
          tarifa_plan_acordada_por?: string | null
          tarifa_plan_moneda?: string | null
          telemedicine?: boolean | null
        }
        Update: {
          acepta_consultas_red?: boolean
          anios_experiencia?: number | null
          bio?: string | null
          city?: string | null
          color?: string
          created_at?: string
          email?: string | null
          en_directorio?: boolean
          estado?: string | null
          experiencia?: Json
          formacion?: Json | null
          foto_url?: string | null
          galeria?: Json
          id?: string
          idiomas?: string[] | null
          license?: string | null
          moneda?: string | null
          name?: string
          organization_id?: string
          phone?: string | null
          plan?: string
          plan_desde?: string | null
          plan_hasta?: string | null
          precio_consulta?: number | null
          registro_publico?: string | null
          reservable_api?: boolean
          slot_minutes?: number | null
          specialty?: string | null
          tarifa_plan?: number | null
          tarifa_plan_acordada_at?: string | null
          tarifa_plan_acordada_por?: string | null
          tarifa_plan_moneda?: string | null
          telemedicine?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "professionals_estado_fkey"
            columns: ["estado"]
            isOneToOne: false
            referencedRelation: "estados_ve"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "professionals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          acceso_quitado_at: string | null
          acceso_quitado_por: string | null
          created_at: string
          document: string | null
          full_name: string | null
          id: string
          license: string | null
          org_anterior: string | null
          org_solicitada: string | null
          organization_id: string | null
          professional_id: string | null
          rol_solicitado: string | null
          role: string
          solicitado_at: string | null
          specialty: string | null
        }
        Insert: {
          acceso_quitado_at?: string | null
          acceso_quitado_por?: string | null
          created_at?: string
          document?: string | null
          full_name?: string | null
          id: string
          license?: string | null
          org_anterior?: string | null
          org_solicitada?: string | null
          organization_id?: string | null
          professional_id?: string | null
          rol_solicitado?: string | null
          role?: string
          solicitado_at?: string | null
          specialty?: string | null
        }
        Update: {
          acceso_quitado_at?: string | null
          acceso_quitado_por?: string | null
          created_at?: string
          document?: string | null
          full_name?: string | null
          id?: string
          license?: string | null
          org_anterior?: string | null
          org_solicitada?: string | null
          organization_id?: string | null
          professional_id?: string | null
          rol_solicitado?: string | null
          role?: string
          solicitado_at?: string | null
          specialty?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      publicaciones: {
        Row: {
          autor_tipo: string
          creada_por: string | null
          created_at: string
          enlace: string | null
          estado: string
          id: string
          media: Json
          moderada_at: string | null
          moderada_por: string | null
          oculta_motivo: string | null
          organization_id: string | null
          professional_id: string | null
          publicada_at: string | null
          texto: string
          tipo: string
          titulo: string | null
          vistas: number
        }
        Insert: {
          autor_tipo: string
          creada_por?: string | null
          created_at?: string
          enlace?: string | null
          estado?: string
          id?: string
          media?: Json
          moderada_at?: string | null
          moderada_por?: string | null
          oculta_motivo?: string | null
          organization_id?: string | null
          professional_id?: string | null
          publicada_at?: string | null
          texto: string
          tipo?: string
          titulo?: string | null
          vistas?: number
        }
        Update: {
          autor_tipo?: string
          creada_por?: string | null
          created_at?: string
          enlace?: string | null
          estado?: string
          id?: string
          media?: Json
          moderada_at?: string | null
          moderada_por?: string | null
          oculta_motivo?: string | null
          organization_id?: string | null
          professional_id?: string | null
          publicada_at?: string | null
          texto?: string
          tipo?: string
          titulo?: string | null
          vistas?: number
        }
        Relationships: [
          {
            foreignKeyName: "publicaciones_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicaciones_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      rangos_referencia: {
        Row: {
          analito: string
          analito_norm: string | null
          created_at: string
          edad_max: number
          edad_min: number
          id: string
          nota: string | null
          organization_id: string | null
          ref_max: number | null
          ref_min: number | null
          sexo: string | null
          unidad: string | null
        }
        Insert: {
          analito: string
          analito_norm?: string | null
          created_at?: string
          edad_max?: number
          edad_min?: number
          id?: string
          nota?: string | null
          organization_id?: string | null
          ref_max?: number | null
          ref_min?: number | null
          sexo?: string | null
          unidad?: string | null
        }
        Update: {
          analito?: string
          analito_norm?: string | null
          created_at?: string
          edad_max?: number
          edad_min?: number
          id?: string
          nota?: string | null
          organization_id?: string | null
          ref_max?: number | null
          ref_min?: number | null
          sexo?: string | null
          unidad?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rangos_referencia_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      registros_eliminados: {
        Row: {
          contenido: Json
          eliminado_at: string
          eliminado_nombre: string | null
          eliminado_por: string | null
          eliminado_rol: string | null
          id: string
          organization_id: string
          paciente_id: string | null
          registro_id: string | null
          tabla: string
        }
        Insert: {
          contenido: Json
          eliminado_at?: string
          eliminado_nombre?: string | null
          eliminado_por?: string | null
          eliminado_rol?: string | null
          id?: string
          organization_id: string
          paciente_id?: string | null
          registro_id?: string | null
          tabla: string
        }
        Update: {
          contenido?: Json
          eliminado_at?: string
          eliminado_nombre?: string | null
          eliminado_por?: string | null
          eliminado_rol?: string | null
          id?: string
          organization_id?: string
          paciente_id?: string | null
          registro_id?: string | null
          tabla?: string
        }
        Relationships: [
          {
            foreignKeyName: "registros_eliminados_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rol_permisos: {
        Row: {
          permiso: string
          rol_id: string
        }
        Insert: {
          permiso: string
          rol_id: string
        }
        Update: {
          permiso?: string
          rol_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rol_permisos_permiso_fkey"
            columns: ["permiso"]
            isOneToOne: false
            referencedRelation: "permisos"
            referencedColumns: ["clave"]
          },
          {
            foreignKeyName: "rol_permisos_rol_id_fkey"
            columns: ["rol_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          clave: string
          created_at: string
          id: string
          nombre: string
          orden: number
          organization_id: string
          predefinido: boolean
        }
        Insert: {
          clave: string
          created_at?: string
          id?: string
          nombre: string
          orden?: number
          organization_id: string
          predefinido?: boolean
        }
        Update: {
          clave?: string
          created_at?: string
          id?: string
          nombre?: string
          orden?: number
          organization_id?: string
          predefinido?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rx_packages: {
        Row: {
          created_at: string | null
          id: string
          items: Json
          name: string
          organization_id: string | null
          owner_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          items?: Json
          name: string
          organization_id?: string | null
          owner_id?: string
        }
        Update: {
          created_at?: string | null
          id?: string
          items?: Json
          name?: string
          organization_id?: string | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rx_packages_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sedes: {
        Row: {
          activa: boolean
          ciudad: string | null
          created_at: string
          direccion: string | null
          es_online: boolean
          estado: string | null
          id: string
          mapa_url: string | null
          moneda: string | null
          nombre: string
          orden: number
          organization_id: string
          precio: number | null
          professional_id: string
          telefono: string | null
        }
        Insert: {
          activa?: boolean
          ciudad?: string | null
          created_at?: string
          direccion?: string | null
          es_online?: boolean
          estado?: string | null
          id?: string
          mapa_url?: string | null
          moneda?: string | null
          nombre: string
          orden?: number
          organization_id: string
          precio?: number | null
          professional_id: string
          telefono?: string | null
        }
        Update: {
          activa?: boolean
          ciudad?: string | null
          created_at?: string
          direccion?: string | null
          es_online?: boolean
          estado?: string | null
          id?: string
          mapa_url?: string | null
          moneda?: string | null
          nombre?: string
          orden?: number
          organization_id?: string
          precio?: number | null
          professional_id?: string
          telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sedes_estado_fkey"
            columns: ["estado"]
            isOneToOne: false
            referencedRelation: "estados_ve"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "sedes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sedes_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      surgeries: {
        Row: {
          admission_id: string | null
          anesthesia: string | null
          created_at: string
          er_visit_id: string | null
          findings: string | null
          id: string
          notes: string | null
          organization_id: string
          patient_id: string | null
          performed_at: string | null
          procedure: string
          professional_id: string | null
          scheduled_at: string | null
          status: string
          surgeon: string | null
        }
        Insert: {
          admission_id?: string | null
          anesthesia?: string | null
          created_at?: string
          er_visit_id?: string | null
          findings?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          patient_id?: string | null
          performed_at?: string | null
          procedure: string
          professional_id?: string | null
          scheduled_at?: string | null
          status?: string
          surgeon?: string | null
        }
        Update: {
          admission_id?: string | null
          anesthesia?: string | null
          created_at?: string
          er_visit_id?: string | null
          findings?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          patient_id?: string | null
          performed_at?: string | null
          procedure?: string
          professional_id?: string | null
          scheduled_at?: string | null
          status?: string
          surgeon?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "surgeries_admission_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_er_visit_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_patient_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_professional_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      tarifas_prevision: {
        Row: {
          id: string
          moneda: string
          organization_id: string
          precio: number
          prevision: string
          professional_id: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          moneda: string
          organization_id: string
          precio: number
          prevision: string
          professional_id?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          moneda?: string
          organization_id?: string
          precio?: number
          prevision?: string
          professional_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarifas_prevision_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_prevision_prevision_fkey"
            columns: ["prevision"]
            isOneToOne: false
            referencedRelation: "previsiones"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "tarifas_prevision_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      tasas_cambio: {
        Row: {
          corregida_at: string | null
          corregida_por: string | null
          created_at: string
          fecha: string
          fuente: string
          moneda: string
          motivo: string | null
          tasa: number
          tasa_bcv: number | null
        }
        Insert: {
          corregida_at?: string | null
          corregida_por?: string | null
          created_at?: string
          fecha: string
          fuente: string
          moneda: string
          motivo?: string | null
          tasa: number
          tasa_bcv?: number | null
        }
        Update: {
          corregida_at?: string | null
          corregida_por?: string | null
          created_at?: string
          fecha?: string
          fuente?: string
          moneda?: string
          motivo?: string | null
          tasa?: number
          tasa_bcv?: number | null
        }
        Relationships: []
      }
      terminos_plataforma: {
        Row: {
          activo: boolean
          contenido: string
          created_at: string
          titulo: string
          version: string
          vigente_desde: string
        }
        Insert: {
          activo?: boolean
          contenido: string
          created_at?: string
          titulo: string
          version: string
          vigente_desde?: string
        }
        Update: {
          activo?: boolean
          contenido?: string
          created_at?: string
          titulo?: string
          version?: string
          vigente_desde?: string
        }
        Relationships: []
      }
      uci_beds: {
        Row: {
          created_at: string
          id: string
          label: string
          note: string | null
          organization_id: string
          sort_order: number
          status: string
          unit_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          note?: string | null
          organization_id?: string
          sort_order?: number
          status?: string
          unit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          note?: string | null
          organization_id?: string
          sort_order?: number
          status?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uci_beds_org_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uci_beds_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "uci_units"
            referencedColumns: ["id"]
          },
        ]
      }
      uci_movements: {
        Row: {
          actor: string | null
          created_at: string
          from_bed_id: string | null
          id: string
          kind: string
          name: string | null
          note: string | null
          organization_id: string
          patient_id: string | null
          to_bed_id: string | null
        }
        Insert: {
          actor?: string | null
          created_at?: string
          from_bed_id?: string | null
          id?: string
          kind?: string
          name?: string | null
          note?: string | null
          organization_id?: string
          patient_id?: string | null
          to_bed_id?: string | null
        }
        Update: {
          actor?: string | null
          created_at?: string
          from_bed_id?: string | null
          id?: string
          kind?: string
          name?: string | null
          note?: string | null
          organization_id?: string
          patient_id?: string | null
          to_bed_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "uci_movements_from_bed_id_fkey"
            columns: ["from_bed_id"]
            isOneToOne: false
            referencedRelation: "uci_beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uci_movements_org_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uci_movements_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "uci_patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uci_movements_to_bed_id_fkey"
            columns: ["to_bed_id"]
            isOneToOne: false
            referencedRelation: "uci_beds"
            referencedColumns: ["id"]
          },
        ]
      }
      uci_patients: {
        Row: {
          active: boolean
          admitted_at: string
          age: number | null
          bed_id: string | null
          created_at: string
          discharged_at: string | null
          id: string
          initials: string | null
          isolation: string | null
          name: string
          organization_id: string
          planned_action: string | null
          planned_bed_id: string | null
          planned_note: string | null
          priority: string
          sex: string | null
          updated_at: string
          ventilator: boolean
        }
        Insert: {
          active?: boolean
          admitted_at?: string
          age?: number | null
          bed_id?: string | null
          created_at?: string
          discharged_at?: string | null
          id?: string
          initials?: string | null
          isolation?: string | null
          name: string
          organization_id?: string
          planned_action?: string | null
          planned_bed_id?: string | null
          planned_note?: string | null
          priority?: string
          sex?: string | null
          updated_at?: string
          ventilator?: boolean
        }
        Update: {
          active?: boolean
          admitted_at?: string
          age?: number | null
          bed_id?: string | null
          created_at?: string
          discharged_at?: string | null
          id?: string
          initials?: string | null
          isolation?: string | null
          name?: string
          organization_id?: string
          planned_action?: string | null
          planned_bed_id?: string | null
          planned_note?: string | null
          priority?: string
          sex?: string | null
          updated_at?: string
          ventilator?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "uci_patients_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "uci_beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uci_patients_org_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uci_patients_planned_bed_id_fkey"
            columns: ["planned_bed_id"]
            isOneToOne: false
            referencedRelation: "uci_beds"
            referencedColumns: ["id"]
          },
        ]
      }
      uci_units: {
        Row: {
          code: string
          color: string
          created_at: string
          id: string
          name: string
          organization_id: string
          sort_order: number
        }
        Insert: {
          code: string
          color?: string
          created_at?: string
          id?: string
          name: string
          organization_id?: string
          sort_order?: number
        }
        Update: {
          code?: string
          color?: string
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "uci_units_org_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vital_signs: {
        Row: {
          admission_id: string | null
          bp_diastolic: number | null
          bp_systolic: number | null
          created_at: string
          er_visit_id: string | null
          heart_rate: number | null
          id: string
          measured_at: string
          notes: string | null
          organization_id: string
          pain_eva: number | null
          patient_id: string
          resp_rate: number | null
          spo2: number | null
          temperature: number | null
          weight_kg: number | null
        }
        Insert: {
          admission_id?: string | null
          bp_diastolic?: number | null
          bp_systolic?: number | null
          created_at?: string
          er_visit_id?: string | null
          heart_rate?: number | null
          id?: string
          measured_at?: string
          notes?: string | null
          organization_id: string
          pain_eva?: number | null
          patient_id: string
          resp_rate?: number | null
          spo2?: number | null
          temperature?: number | null
          weight_kg?: number | null
        }
        Update: {
          admission_id?: string | null
          bp_diastolic?: number | null
          bp_systolic?: number | null
          created_at?: string
          er_visit_id?: string | null
          heart_rate?: number | null
          id?: string
          measured_at?: string
          notes?: string | null
          organization_id?: string
          pain_eva?: number | null
          patient_id?: string
          resp_rate?: number | null
          spo2?: number | null
          temperature?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vital_signs_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vital_signs_er_visit_id_fkey"
            columns: ["er_visit_id"]
            isOneToOne: false
            referencedRelation: "er_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vital_signs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vital_signs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_config: {
        Row: {
          activo: boolean
          actualizado_at: string
          creado_at: string
          nombre_verificado: string | null
          numero_visible: string | null
          organization_id: string
          phone_number_id: string
          waba_id: string
        }
        Insert: {
          activo?: boolean
          actualizado_at?: string
          creado_at?: string
          nombre_verificado?: string | null
          numero_visible?: string | null
          organization_id: string
          phone_number_id: string
          waba_id: string
        }
        Update: {
          activo?: boolean
          actualizado_at?: string
          creado_at?: string
          nombre_verificado?: string | null
          numero_visible?: string | null
          organization_id?: string
          phone_number_id?: string
          waba_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_config_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_mensajes_entrantes: {
        Row: {
          created_at: string
          id: string
          leido: boolean
          organization_id: string
          patient_id: string | null
          telefono_origen: string
          texto: string | null
          wa_message_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          leido?: boolean
          organization_id: string
          patient_id?: string | null
          telefono_origen: string
          texto?: string | null
          wa_message_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          leido?: boolean
          organization_id?: string
          patient_id?: string | null
          telefono_origen?: string
          texto?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_mensajes_entrantes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensajes_entrantes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_plantillas: {
        Row: {
          categoria: string
          clave_interna: string
          created_at: string
          estado_aprobacion: string
          id: string
          idioma: string
          nombre_meta: string
          orden_parametros: string[]
          organization_id: string
        }
        Insert: {
          categoria: string
          clave_interna: string
          created_at?: string
          estado_aprobacion?: string
          id?: string
          idioma?: string
          nombre_meta: string
          orden_parametros: string[]
          organization_id: string
        }
        Update: {
          categoria?: string
          clave_interna?: string
          created_at?: string
          estado_aprobacion?: string
          id?: string
          idioma?: string
          nombre_meta?: string
          orden_parametros?: string[]
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_plantillas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      patient_plans: {
        Row: {
          account_id: string | null
          activo: boolean | null
          created_at: string | null
          desde: string | null
          hasta: string | null
          id: string | null
          nota: string | null
          plan: string | null
        }
        Insert: {
          account_id?: string | null
          activo?: never
          created_at?: string | null
          desde?: string | null
          hasta?: string | null
          id?: string | null
          nota?: string | null
          plan?: string | null
        }
        Update: {
          account_id?: string | null
          activo?: never
          created_at?: string | null
          desde?: string | null
          hasta?: string | null
          id?: string | null
          nota?: string | null
          plan?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "membresias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "patient_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      agenda_bloquear: {
        Args: {
          p_desde: string
          p_hasta: string
          p_motivo?: string
          p_professional: string
          p_tipo?: string
        }
        Returns: Json
      }
      agenda_desbloquear: { Args: { p_id: string }; Returns: Json }
      agenda_estado: {
        Args: { p_appt: string; p_estado: string; p_motivo?: string }
        Returns: Json
      }
      agenda_horario_guardar: {
        Args: { p_professional: string; p_tramos: Json }
        Returns: Json
      }
      agenda_huecos: {
        Args: {
          p_cuantos?: number
          p_desde?: string
          p_minutos?: number
          p_professional?: string
        }
        Returns: Json
      }
      agenda_indicadores: {
        Args: { p_desde: string; p_hasta: string }
        Returns: Json
      }
      agenda_mover: {
        Args: {
          p_appt: string
          p_desde: string
          p_hasta: string
          p_motivo?: string
          p_professional?: string
          p_sobrecupo?: boolean
        }
        Returns: Json
      }
      agenda_rango: {
        Args: { p_desde: string; p_hasta: string }
        Returns: Json
      }
      anular_cargo: {
        Args: { p_cargo: string; p_motivo: string }
        Returns: Json
      }
      api_clientes_de_mi_clinica: { Args: never; Returns: Json }
      api_v1: { Args: { p?: Json; p_accion: string }; Returns: Json }
      aprobar_usuario: {
        Args: { p_role: string; p_user: string }
        Returns: Json
      }
      assert_my_patient: {
        Args: { p_patient: string }
        Returns: {
          account_id: string
          decided_at: string | null
          decided_by: string | null
          history_access: boolean
          id: string
          identidad_verificada: boolean
          organization_id: string
          patient_id: string
          requested_at: string
          status: string
          verificacion_nota: string | null
        }
        SetofOptions: {
          from: "*"
          to: "patient_links"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      buscar_medicamento: {
        Args: { p_limite?: number; p_texto: string }
        Returns: Json
      }
      caja_cuadre: {
        Args: { p_desde?: string; p_hasta?: string }
        Returns: Json
      }
      cargar_a_cuenta: {
        Args: {
          p_admission?: string
          p_cantidad?: number
          p_categoria?: string
          p_consultation?: string
          p_er_visit?: string
          p_nombre: string
          p_patient?: string
          p_tipo: string
        }
        Returns: Json
      }
      certificado_guardar: {
        Args: {
          p_consultation?: string
          p_dias?: number
          p_dx?: string
          p_issued?: string
          p_kind: string
          p_obs?: string
          p_patient: string
          p_professional?: string
          p_texto: string
        }
        Returns: Json
      }
      certificado_verificar: {
        Args: { p_codigo: string; p_folio: string }
        Returns: Json
      }
      cie10_buscar: {
        Args: { p_limite?: number; p_q: string }
        Returns: {
          capitulo_nombre: string
          codigo: string
          descripcion: string
          uso: string
        }[]
      }
      clinica_lista: { Args: never; Returns: Json }
      clinica_tiene_gestor: { Args: { p_org: string }; Returns: boolean }
      cobrar_cargos: {
        Args: {
          p_cargos: string[]
          p_fecha?: string
          p_forma_pago: string
          p_moneda?: string
          p_tasa?: number
        }
        Returns: Json
      }
      cobro_donde_pagar: {
        Args: { p_concepto: string; p_org?: string }
        Returns: Json
      }
      consentimiento_de: { Args: { p_patient: string }; Returns: Json }
      control_cerrar: {
        Args: { p_control: string; p_motivo?: string }
        Returns: Json
      }
      control_vigente: { Args: { p_control: string }; Returns: boolean }
      controles_cerrar_vencidos: { Args: never; Returns: number }
      current_org_id: { Args: never; Returns: string }
      current_patient_ids: { Args: never; Returns: string[] }
      current_user_role: { Args: never; Returns: string }
      directorio_buscar: {
        Args: {
          p_ciudad?: string
          p_cuantos?: number
          p_desde?: number
          p_especialidad?: string
          p_solo_online?: boolean
          p_texto?: string
        }
        Returns: Json
      }
      directorio_destacados: { Args: { p_cuantos?: number }; Returns: Json }
      directorio_estado_destacado: {
        Args: { p_professional: string }
        Returns: Json
      }
      directorio_filtros: { Args: never; Returns: Json }
      directorio_horarios: {
        Args: { p_desde?: string; p_dias?: number; p_professional: string }
        Returns: Json
      }
      directorio_metricas: {
        Args: { p_dias?: number; p_professional?: string }
        Returns: Json
      }
      directorio_portada: { Args: never; Returns: Json }
      directorio_registrar_vista: {
        Args: { p_professional: string; p_que: string }
        Returns: undefined
      }
      doctoralia_agenda_de_mi_org: {
        Args: { p_agenda_id: string }
        Returns: boolean
      }
      doctoralia_periodos: {
        Args: { p_agenda: string; p_desde?: string; p_dias?: number }
        Returns: Json
      }
      dosis_pediatrica: {
        Args: {
          p_edad_meses?: number
          p_medicamento: string
          p_peso_kg: number
        }
        Returns: Json
      }
      es_admin_plataforma: { Args: never; Returns: boolean }
      es_administrativo: { Args: never; Returns: boolean }
      es_clinico: { Args: never; Returns: boolean }
      es_negacion_de_alergia: { Args: { t: string }; Returns: boolean }
      estado_acuerdo_datos: { Args: never; Returns: Json }
      estado_respaldo: { Args: never; Returns: Json }
      farmacia_dispensar: {
        Args: {
          p_cantidad: number
          p_inventory: string
          p_motivo?: string
          p_patient?: string
          p_prescription?: string
        }
        Returns: Json
      }
      farmacia_estado: { Args: { p_dias_alerta?: number }; Returns: Json }
      farmacia_ingresar: {
        Args: {
          p_cantidad: number
          p_costo?: number
          p_inventory: string
          p_lote: string
          p_proveedor?: string
          p_vencimiento: string
        }
        Returns: Json
      }
      farmacia_trazar_lote: { Args: { p_lote_id: string }; Returns: Json }
      ficha_conservar_hasta: { Args: { p_patient: string }; Returns: string }
      ficha_ultimo_registro: { Args: { p_patient: string }; Returns: string }
      hay_clave_jefatura: { Args: never; Returns: boolean }
      iso8601: { Args: { p_ts: string; p_tz: string }; Returns: string }
      marketing_alcance: { Args: never; Returns: Json }
      membresia_estado: {
        Args: { p_tipo: string; p_titular?: string }
        Returns: Json
      }
      mi_pais: { Args: never; Returns: Json }
      mi_perfil_publico_guardar: { Args: { p: Json }; Returns: Json }
      mi_solicitud: { Args: never; Returns: Json }
      mis_permisos: { Args: never; Returns: string[] }
      network_aprobar: { Args: { p_org: string }; Returns: Json }
      network_rechazar: { Args: { p_org: string }; Returns: Json }
      network_signup: {
        Args: {
          p_ciudad: string
          p_email: string
          p_medicos?: Json
          p_nombre: string
          p_telefono: string
          p_tipo: string
        }
        Returns: Json
      }
      norm_txt: { Args: { t: string }; Returns: string }
      notificaciones_reclamar: {
        Args: { p_limite?: number }
        Returns: {
          canal: string
          created_at: string
          destinatario_id: string
          destinatario_tipo: string
          enviado_at: string | null
          error: string | null
          estado: string
          estado_entrega: string | null
          estado_entrega_at: string | null
          id: string
          intentos: number
          organization_id: string
          plantilla: string
          proveedor_mensaje_id: string | null
          proximo_intento_at: string | null
          telefono_destino: string | null
          variables: Json
        }[]
        SetofOptions: {
          from: "*"
          to: "notificaciones_salientes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      org_solicitudes: {
        Args: never
        Returns: {
          email: string
          estado: string
          fecha: string
          full_name: string
          id: string
          rol: string
        }[]
      }
      org_users: {
        Args: never
        Returns: {
          email: string
          full_name: string
          id: string
          role: string
        }[]
      }
      pago_cotizar: {
        Args: {
          p_appointment?: string
          p_concepto: string
          p_moneda?: string
          p_plan?: string
          p_professional?: string
        }
        Returns: Json
      }
      pago_decidir: {
        Args: { p_confirmar: boolean; p_motivo?: string; p_pago: string }
        Returns: Json
      }
      pago_declarar: {
        Args: {
          p_appointment?: string
          p_clave?: string
          p_comprobante?: string
          p_concepto: string
          p_cuenta_cobro: string
          p_monto: number
          p_org?: string
          p_plan?: string
          p_professional?: string
          p_referencia: string
        }
        Returns: Json
      }
      pago_online_iniciar: {
        Args: {
          p_appointment?: string
          p_concepto: string
          p_moneda?: string
          p_plan?: string
          p_professional?: string
          p_proveedor?: string
        }
        Returns: Json
      }
      pago_online_resultado: {
        Args: { p_estado_flow: number; p_respuesta?: Json; p_token: string }
        Returns: Json
      }
      pago_online_token: {
        Args: { p_orden: string; p_pago: string; p_token: string }
        Returns: undefined
      }
      pago_pasarela_resultado: {
        Args: {
          p_estado: string
          p_evento_id: string
          p_moneda?: string
          p_monto?: number
          p_proveedor: string
          p_respuesta?: Json
          p_token: string
        }
        Returns: Json
      }
      pago_tomar_revision: { Args: { p_pago: string }; Returns: Json }
      pagos_pendientes: { Args: never; Returns: number }
      patient_link_decidir: {
        Args: { p_history?: boolean; p_link: string; p_status: string }
        Returns: Json
      }
      perfil_medico: { Args: { p_professional: string }; Returns: Json }
      plan_adherir: {
        Args: { p_moneda?: string; p_professional: string; p_tarifa: number }
        Returns: Json
      }
      plan_por_liquidar: {
        Args: never
        Returns: {
          atenciones: number
          clinica: string
          desde: string
          hasta: string
          moneda: string
          profesional: string
          total: number
        }[]
      }
      plan_retirar: { Args: { p_professional: string }; Returns: Json }
      plan_vigente: { Args: { p_account: string }; Returns: string }
      plataforma_api_clientes: { Args: never; Returns: Json }
      plataforma_api_crear: {
        Args: {
          p_contacto: string
          p_entorno: string
          p_limite?: number
          p_nombre: string
          p_organizaciones: string[]
          p_permisos: string[]
        }
        Returns: Json
      }
      plataforma_api_revocar: { Args: { p_id: string }; Returns: Json }
      plataforma_clinicas: { Args: never; Returns: Json }
      plataforma_contenido: { Args: { p_tipo: string }; Returns: Json }
      plataforma_decidir_clinica: {
        Args: { p_decision: string; p_motivo?: string; p_org: string }
        Returns: Json
      }
      plataforma_moderar: {
        Args: {
          p_id: string
          p_motivo?: string
          p_ocultar: boolean
          p_tipo: string
        }
        Returns: Json
      }
      plataforma_pagos: { Args: never; Returns: Json }
      portal_aceptar_terminos: { Args: { p_version: string }; Returns: Json }
      portal_agenda_corta: {
        Args: { p_desde?: string; p_dias?: number; p_professionals: string[] }
        Returns: Json
      }
      portal_agendar_telemedicina: {
        Args: {
          p_prevision?: string
          p_professional: string
          p_reason: string
          p_starts_at: string
        }
        Returns: Json
      }
      portal_avisos: {
        Args: { p_marcar?: boolean; p_patient: string }
        Returns: Json
      }
      portal_bundle: { Args: { p_patient: string }; Returns: Json }
      portal_cancelar_teleconsulta: {
        Args: { p_appointment: string; p_motivo?: string }
        Returns: Json
      }
      portal_certificados: { Args: { p_patient: string }; Returns: Json }
      portal_chat: {
        Args: { p_patient: string; p_professional: string }
        Returns: Json
      }
      portal_consultar_red: {
        Args: { p_body: string; p_professional: string }
        Returns: Json
      }
      portal_control_elegir: {
        Args: { p_control: string; p_modalidad: string }
        Returns: Json
      }
      portal_controles: { Args: { p_patient: string }; Returns: Json }
      portal_historia_unificada: { Args: never; Returns: Json }
      portal_horarios_libres: {
        Args: { p_desde: string; p_dias?: number; p_professional: string }
        Returns: Json
      }
      portal_inicio: { Args: { p_patient: string }; Returns: Json }
      portal_marketing: {
        Args: { p_acepta: boolean; p_origen?: string }
        Returns: Json
      }
      portal_me: { Args: never; Returns: Json }
      portal_mi_prevision: {
        Args: { p_guardar?: boolean; p_prevision?: string }
        Returns: Json
      }
      portal_mis_accesos: { Args: { p_dias?: number }; Returns: Json }
      portal_mis_medicos: { Args: { p_patient: string }; Returns: Json }
      portal_mis_permisos: { Args: never; Returns: Json }
      portal_mis_solicitudes: { Args: { p_patient: string }; Returns: Json }
      portal_mis_teleconsultas: { Args: never; Returns: Json }
      portal_network: {
        Args: {
          p_busqueda?: string
          p_especialidad?: string
          p_estado?: string
        }
        Returns: Json
      }
      portal_novedades: {
        Args: {
          p_cuantas?: number
          p_desde?: number
          p_solo_mis_medicos?: boolean
        }
        Returns: Json
      }
      portal_opinar: {
        Args: { p_appointment: string; p_puntaje: number; p_texto?: string }
        Returns: Json
      }
      portal_para_opinar: { Args: never; Returns: Json }
      portal_reclamar_ficha: {
        Args: { p_birthdate?: string; p_document: string }
        Returns: Json
      }
      portal_revocar_consentimiento: {
        Args: { p_link: string; p_motivo?: string }
        Returns: Json
      }
      portal_send_message: {
        Args: {
          p_body: string
          p_exam_result?: string
          p_patient: string
          p_professional: string
        }
        Returns: Json
      }
      portal_solicitar: {
        Args: {
          p_detail: string
          p_kind: string
          p_patient: string
          p_professional: string
        }
        Returns: Json
      }
      portal_terminos: { Args: never; Returns: Json }
      precios_faltantes: { Args: { p_dias?: number }; Returns: Json }
      previsiones_red: { Args: never; Returns: Json }
      pruebas_redmedica: {
        Args: never
        Returns: {
          area: string
          esperado: string
          estado: string
          obtenido: string
          prueba: string
        }[]
      }
      puede_ver_caja: { Args: never; Returns: boolean }
      quitar_acceso: {
        Args: { p_motivo?: string; p_user: string }
        Returns: Json
      }
      rango_eliminar: { Args: { p_id: string }; Returns: Json }
      rango_guardar: { Args: { p: Json }; Returns: Json }
      rango_sugerido: {
        Args: { p_analito: string; p_patient: string }
        Returns: Json
      }
      rechazar_solicitud: { Args: { p_user: string }; Returns: Json }
      record_audit: {
        Args: {
          p_action: string
          p_detail?: string
          p_entity_id?: string
          p_entity_type?: string
          p_patient_id?: string
        }
        Returns: undefined
      }
      recordatorios_encolar: { Args: never; Returns: number }
      registrar_acuerdo_datos: {
        Args: {
          p_cargo?: string
          p_documento?: string
          p_fecha: string
          p_firmante: string
          p_version: string
        }
        Returns: Json
      }
      registrar_consentimiento: {
        Args: {
          p_alcance?: string
          p_documento?: string
          p_fecha: string
          p_firmante: string
          p_link: string
          p_medio: string
          p_parentesco?: string
          p_version: string
        }
        Returns: Json
      }
      registrar_consentimiento_paciente: {
        Args: {
          p_alcance?: string
          p_documento?: string
          p_fecha: string
          p_firmante: string
          p_medio: string
          p_parentesco?: string
          p_patient: string
          p_version: string
        }
        Returns: Json
      }
      registrar_respaldo: {
        Args: { p_completo?: boolean; p_registros?: number }
        Returns: Json
      }
      registros_eliminados_ver: { Args: { p_dias?: number }; Returns: Json }
      reporte_estadistico: {
        Args: { p_desde: string; p_hasta: string }
        Returns: Json
      }
      respaldo_armar: { Args: { p_org: string }; Returns: Json }
      respaldo_completo: { Args: { p_org?: string }; Returns: Json }
      respaldo_tabla: {
        Args: { p_cuantas?: number; p_desde?: number; p_tabla: string }
        Returns: Json
      }
      respaldo_tablas: { Args: never; Returns: Json }
      respaldo_usuarios: { Args: never; Returns: Json }
      restaurar_respaldo: {
        Args: { p_backup: Json; p_esquema?: string }
        Returns: Json
      }
      resultado_cargar: { Args: { p: Json }; Returns: Json }
      retencion_estado: { Args: never; Returns: Json }
      revocar_acuerdo_datos: { Args: { p_motivo: string }; Returns: Json }
      rol_crear: {
        Args: { p_copiar_de?: string; p_nombre: string }
        Returns: Json
      }
      rol_eliminar: { Args: { p_clave: string }; Returns: Json }
      rol_guardar: {
        Args: { p_clave: string; p_nombre: string; p_permisos: string[] }
        Returns: Json
      }
      roles_listar: {
        Args: never
        Returns: {
          clave: string
          nombre: string
          orden: number
          permisos: string[]
          personas: number
          predefinido: boolean
        }[]
      }
      rx_dedup_interacciones: { Args: { p: Json }; Returns: Json }
      rx_validar: { Args: { p_items: Json; p_patient: string }; Returns: Json }
      rx_validar_dedup: { Args: { p: Json }; Returns: Json }
      rx_validar_interno: {
        Args: { p_items: Json; p_patient: string }
        Returns: Json
      }
      salud_sistema: { Args: never; Returns: Json }
      sedes_de: { Args: { p_professional: string }; Returns: Json }
      sembrar_roles: { Args: { p_org: string }; Returns: undefined }
      set_clave_jefatura: { Args: { p_clave: string }; Returns: Json }
      set_secretaria_ve_caja: { Args: { p_valor: boolean }; Returns: Json }
      set_user_role: { Args: { p_role: string; p_user: string }; Returns: Json }
      tarifa_consulta: {
        Args: { p_prevision?: string; p_professional: string }
        Returns: Json
      }
      tarifas_para: {
        Args: { p_prevision?: string; p_professionals: string[] }
        Returns: Json
      }
      tasa_actual: { Args: { p_moneda?: string }; Returns: Json }
      tasa_corregir: {
        Args: {
          p_fecha: string
          p_moneda?: string
          p_motivo: string
          p_tasa: number
        }
        Returns: Json
      }
      tasa_registrar_bcv: {
        Args: { p_fecha: string; p_moneda?: string; p_tasa: number }
        Returns: Json
      }
      tiene_permiso: { Args: { p: string }; Returns: boolean }
      tiene_rol: { Args: { p_roles: string[] }; Returns: boolean }
      unaccent_simple: { Args: { t: string }; Returns: string }
      usuarios_fichas: {
        Args: never
        Returns: {
          professional_id: string
          user_id: string
        }[]
      }
      validar_cargo_de: {
        Args: { p_descripcion: string; p_patient: string; p_tipo: string }
        Returns: Json
      }
      verificar_clave_jefatura: { Args: { p_clave: string }; Returns: Json }
      video_autorizar: { Args: { p_appointment: string }; Returns: Json }
      vincular_ficha: {
        Args: { p_profesional: string; p_user: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
