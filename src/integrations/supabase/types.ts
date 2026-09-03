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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_chat_history: {
        Row: {
          church_id: string
          created_at: string
          id: string
          message: string
          response: string
          user_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          id?: string
          message: string
          response: string
          user_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          id?: string
          message?: string
          response?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_history_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_dashboard_reports: {
        Row: {
          church_id: string
          created_by: string
          generated_at: string
          id: string
          period: string
          report_text: string
        }
        Insert: {
          church_id: string
          created_by: string
          generated_at?: string
          id?: string
          period?: string
          report_text: string
        }
        Update: {
          church_id?: string
          created_by?: string
          generated_at?: string
          id?: string
          period?: string
          report_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_dashboard_reports_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_error_logs: {
        Row: {
          church_id: string
          created_at: string
          error_message: string
          error_stack: string | null
          feature: string
          id: string
          provider_status: number | null
          user_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          error_message: string
          error_stack?: string | null
          feature: string
          id?: string
          provider_status?: number | null
          user_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          error_message?: string
          error_stack?: string | null
          feature?: string
          id?: string
          provider_status?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_error_logs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_member_alerts: {
        Row: {
          church_id: string
          created_at: string
          days_absent: number | null
          id: string
          last_attendance_date: string | null
          member_id: string
          message: string | null
          resolved: boolean
          risk_level: string
        }
        Insert: {
          church_id: string
          created_at?: string
          days_absent?: number | null
          id?: string
          last_attendance_date?: string | null
          member_id: string
          message?: string | null
          resolved?: boolean
          risk_level?: string
        }
        Update: {
          church_id?: string
          created_at?: string
          days_absent?: number | null
          id?: string
          last_attendance_date?: string | null
          member_id?: string
          message?: string | null
          resolved?: boolean
          risk_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_member_alerts_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_member_alerts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_control: {
        Row: {
          church_id: string
          executions_today: number
          id: string
          last_reset_date: string
          user_id: string
        }
        Insert: {
          church_id: string
          executions_today?: number
          id?: string
          last_reset_date?: string
          user_id: string
        }
        Update: {
          church_id?: string
          executions_today?: number
          id?: string
          last_reset_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_control_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          church_id: string
          content: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          target_roles: Database["public"]["Enums"]["app_role"][] | null
          title: string
        }
        Insert: {
          church_id: string
          content: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          target_roles?: Database["public"]["Enums"]["app_role"][] | null
          title: string
        }
        Update: {
          church_id?: string
          content?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          target_roles?: Database["public"]["Enums"]["app_role"][] | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      app_module_configs: {
        Row: {
          church_id: string
          config: Json
          created_at: string
          id: string
          module_key: string
          updated_at: string
        }
        Insert: {
          church_id: string
          config?: Json
          created_at?: string
          id?: string
          module_key: string
          updated_at?: string
        }
        Update: {
          church_id?: string
          config?: Json
          created_at?: string
          id?: string
          module_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_module_configs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      asaas_payments: {
        Row: {
          asaas_customer_id: string | null
          asaas_payment_id: string
          bank_slip_url: string | null
          billing_type: string
          church_id: string
          created_at: string
          due_date: string | null
          id: string
          invoice_url: string | null
          paid_at: string | null
          pix_payload: string | null
          pix_qr_code: string | null
          plan: string
          raw_payload: Json | null
          status: string
          updated_at: string
          user_id: string
          value: number
        }
        Insert: {
          asaas_customer_id?: string | null
          asaas_payment_id: string
          bank_slip_url?: string | null
          billing_type: string
          church_id: string
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_url?: string | null
          paid_at?: string | null
          pix_payload?: string | null
          pix_qr_code?: string | null
          plan: string
          raw_payload?: Json | null
          status?: string
          updated_at?: string
          user_id: string
          value: number
        }
        Update: {
          asaas_customer_id?: string | null
          asaas_payment_id?: string
          bank_slip_url?: string | null
          billing_type?: string
          church_id?: string
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_url?: string | null
          paid_at?: string | null
          pix_payload?: string | null
          pix_qr_code?: string | null
          plan?: string
          raw_payload?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          church_id: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          user_id: string
        }
        Insert: {
          action: string
          church_id: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          church_id?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      cell_leaders: {
        Row: {
          cell_id: string
          church_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          cell_id: string
          church_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          cell_id?: string
          church_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cell_leaders_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_leaders_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_leadership_development: {
        Row: {
          cell_id: string
          church_id: string
          created_at: string | null
          created_by: string | null
          id: string
          identified_at: string | null
          member_id: string
          notes: string | null
          potential_level: string | null
          updated_at: string | null
        }
        Insert: {
          cell_id: string
          church_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          identified_at?: string | null
          member_id: string
          notes?: string | null
          potential_level?: string | null
          updated_at?: string | null
        }
        Update: {
          cell_id?: string
          church_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          identified_at?: string | null
          member_id?: string
          notes?: string | null
          potential_level?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_leadership_development_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_leadership_development_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_leadership_development_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_members: {
        Row: {
          cell_id: string | null
          created_at: string | null
          id: string
          member_id: string | null
        }
        Insert: {
          cell_id?: string | null
          created_at?: string | null
          id?: string
          member_id?: string | null
        }
        Update: {
          cell_id?: string | null
          created_at?: string | null
          id?: string
          member_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_members_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_members_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_pastoral_care: {
        Row: {
          care_date: string | null
          care_type: string
          cell_id: string
          church_id: string
          created_at: string | null
          created_by: string | null
          id: string
          member_id: string
          notes: string | null
        }
        Insert: {
          care_date?: string | null
          care_type: string
          cell_id: string
          church_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          member_id: string
          notes?: string | null
        }
        Update: {
          care_date?: string | null
          care_type?: string
          cell_id?: string
          church_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          member_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_pastoral_care_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_pastoral_care_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_pastoral_care_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_prayer_requests: {
        Row: {
          answered_at: string | null
          cell_id: string
          church_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          is_answered: boolean | null
          leader_notes: string | null
          member_id: string | null
          request: string
          updated_at: string | null
        }
        Insert: {
          answered_at?: string | null
          cell_id: string
          church_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_answered?: boolean | null
          leader_notes?: string | null
          member_id?: string | null
          request: string
          updated_at?: string | null
        }
        Update: {
          answered_at?: string | null
          cell_id?: string
          church_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_answered?: boolean | null
          leader_notes?: string | null
          member_id?: string | null
          request?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_prayer_requests_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_prayer_requests_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_prayer_requests_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_report_attendance: {
        Row: {
          created_at: string
          id: string
          member_id: string
          present: boolean
          report_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          present?: boolean
          report_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          present?: boolean
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cell_report_attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_report_attendance_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "cell_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_reports: {
        Row: {
          ai_report: string | null
          attendance: number
          cell_id: string
          church_id: string
          conversions: number
          created_at: string
          created_by: string | null
          decided: Json | null
          id: string
          notes: string | null
          offering: number | null
          report_date: string
          visitors: number
        }
        Insert: {
          ai_report?: string | null
          attendance?: number
          cell_id: string
          church_id: string
          conversions?: number
          created_at?: string
          created_by?: string | null
          decided?: Json | null
          id?: string
          notes?: string | null
          offering?: number | null
          report_date: string
          visitors?: number
        }
        Update: {
          ai_report?: string | null
          attendance?: number
          cell_id?: string
          church_id?: string
          conversions?: number
          created_at?: string
          created_by?: string | null
          decided?: Json | null
          id?: string
          notes?: string | null
          offering?: number | null
          report_date?: string
          visitors?: number
        }
        Relationships: [
          {
            foreignKeyName: "cell_reports_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_church_fk"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_visitors: {
        Row: {
          accepted_christ: boolean | null
          cell_id: string
          church_id: string
          created_at: string | null
          email: string | null
          follow_up_status: string | null
          full_name: string
          id: string
          invited_by: string | null
          notes: string | null
          phone: string | null
          updated_at: string | null
          visit_date: string
        }
        Insert: {
          accepted_christ?: boolean | null
          cell_id: string
          church_id: string
          created_at?: string | null
          email?: string | null
          follow_up_status?: string | null
          full_name: string
          id?: string
          invited_by?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string | null
          visit_date?: string
        }
        Update: {
          accepted_christ?: boolean | null
          cell_id?: string
          church_id?: string
          created_at?: string | null
          email?: string | null
          follow_up_status?: string | null
          full_name?: string
          id?: string
          invited_by?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string | null
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "cell_visitors_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_visitors_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cell_visitors_invited_by_fk"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      cells: {
        Row: {
          address: string | null
          church_id: string
          cover_image_url: string | null
          created_at: string | null
          day_of_week: string | null
          id: string
          is_active: boolean
          leader_id: string | null
          leader_user_id: string | null
          maps_link: string | null
          name: string
          network: string | null
          supervisor_id: string | null
          supervisor_user_id: string | null
          time: string | null
          updated_at: string
          vice_leader_1_id: string | null
          vice_leader_2_id: string | null
        }
        Insert: {
          address?: string | null
          church_id: string
          cover_image_url?: string | null
          created_at?: string | null
          day_of_week?: string | null
          id?: string
          is_active?: boolean
          leader_id?: string | null
          leader_user_id?: string | null
          maps_link?: string | null
          name: string
          network?: string | null
          supervisor_id?: string | null
          supervisor_user_id?: string | null
          time?: string | null
          updated_at?: string
          vice_leader_1_id?: string | null
          vice_leader_2_id?: string | null
        }
        Update: {
          address?: string | null
          church_id?: string
          cover_image_url?: string | null
          created_at?: string | null
          day_of_week?: string | null
          id?: string
          is_active?: boolean
          leader_id?: string | null
          leader_user_id?: string | null
          maps_link?: string | null
          name?: string
          network?: string | null
          supervisor_id?: string | null
          supervisor_user_id?: string | null
          time?: string | null
          updated_at?: string
          vice_leader_1_id?: string | null
          vice_leader_2_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cells_church_fk"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cells_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cells_leader_fk"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cells_supervisor_fk"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cells_vice_leader_1_id_fkey"
            columns: ["vice_leader_1_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cells_vice_leader_2_id_fkey"
            columns: ["vice_leader_2_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      church_assets: {
        Row: {
          acquired_at: string | null
          category: string
          church_id: string
          condition: string | null
          created_at: string
          estimated_value: number | null
          id: string
          location: string | null
          name: string
          notes: string | null
          quantity: number
          updated_at: string
        }
        Insert: {
          acquired_at?: string | null
          category?: string
          church_id: string
          condition?: string | null
          created_at?: string
          estimated_value?: number | null
          id?: string
          location?: string | null
          name: string
          notes?: string | null
          quantity?: number
          updated_at?: string
        }
        Update: {
          acquired_at?: string | null
          category?: string
          church_id?: string
          condition?: string | null
          created_at?: string
          estimated_value?: number | null
          id?: string
          location?: string | null
          name?: string
          notes?: string | null
          quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "church_assets_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      church_features: {
        Row: {
          ai_enabled: boolean
          ai_trial_enabled: boolean
          ai_trial_end: string | null
          ai_trial_start: string | null
          church_id: string
          id: string
        }
        Insert: {
          ai_enabled?: boolean
          ai_trial_enabled?: boolean
          ai_trial_end?: string | null
          ai_trial_start?: string | null
          church_id: string
          id?: string
        }
        Update: {
          ai_enabled?: boolean
          ai_trial_enabled?: boolean
          ai_trial_end?: string | null
          ai_trial_start?: string | null
          church_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "church_features_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: true
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      church_settings: {
        Row: {
          bank_account: string | null
          bank_account_type: string | null
          bank_agency: string | null
          bank_name: string | null
          cell_offering_account_id: string | null
          church_id: string
          created_at: string
          id: string
          ignore_imported_in_metrics: boolean
          pix_holder_name: string | null
          pix_key: string | null
          pix_key_type: string | null
          updated_at: string
        }
        Insert: {
          bank_account?: string | null
          bank_account_type?: string | null
          bank_agency?: string | null
          bank_name?: string | null
          cell_offering_account_id?: string | null
          church_id: string
          created_at?: string
          id?: string
          ignore_imported_in_metrics?: boolean
          pix_holder_name?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          updated_at?: string
        }
        Update: {
          bank_account?: string | null
          bank_account_type?: string | null
          bank_agency?: string | null
          bank_name?: string | null
          cell_offering_account_id?: string | null
          church_id?: string
          created_at?: string
          id?: string
          ignore_imported_in_metrics?: boolean
          pix_holder_name?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "church_settings_cell_offering_account_id_fkey"
            columns: ["cell_offering_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "church_settings_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: true
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      churches: {
        Row: {
          address: string | null
          city: string | null
          cnpj: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean
          logo_url: string | null
          maps_link: string | null
          max_members: number | null
          ministry_name: string | null
          ministry_network_id: string | null
          name: string
          phone: string | null
          plan: string
          primary_color: string | null
          secondary_color: string | null
          slug: string | null
          state: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          cnpj?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          maps_link?: string | null
          max_members?: number | null
          ministry_name?: string | null
          ministry_network_id?: string | null
          name: string
          phone?: string | null
          plan?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          cnpj?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          maps_link?: string | null
          max_members?: number | null
          ministry_name?: string | null
          ministry_network_id?: string | null
          name?: string
          phone?: string | null
          plan?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "churches_ministry_network_id_fkey"
            columns: ["ministry_network_id"]
            isOneToOne: false
            referencedRelation: "ministries_network"
            referencedColumns: ["id"]
          },
        ]
      }
      congregations: {
        Row: {
          address: string | null
          church_id: string
          city: string | null
          created_at: string
          id: string
          is_active: boolean | null
          is_main: boolean | null
          name: string
          state: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          church_id: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          is_main?: boolean | null
          name: string
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          church_id?: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          is_main?: boolean | null
          name?: string
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "congregations_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      consolidation_assignees: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          church_id: string
          consolidation_id: string
          consolidator_member_id: string
          id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          church_id: string
          consolidation_id: string
          consolidator_member_id: string
          id?: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          church_id?: string
          consolidation_id?: string
          consolidator_member_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consolidation_assignees_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_assignees_consolidation_id_fkey"
            columns: ["consolidation_id"]
            isOneToOne: false
            referencedRelation: "consolidation_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_assignees_consolidator_member_id_fkey"
            columns: ["consolidator_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      consolidation_records: {
        Row: {
          baptism_date: string | null
          cell_integration_date: string | null
          church_id: string
          consolidation_end_date: string | null
          consolidation_start_date: string | null
          consolidator_id: string | null
          contact_date: string | null
          contact_evaluation: string | null
          contact_made: boolean | null
          contact_reason: string | null
          created_at: string | null
          created_by: string | null
          decision_date: string | null
          first_visit_date: string | null
          id: string
          last_visit_date: string | null
          member_id: string
          notes: string | null
          stage: string
          status: string | null
          updated_at: string | null
          visit_count: number
          visit_date: string | null
        }
        Insert: {
          baptism_date?: string | null
          cell_integration_date?: string | null
          church_id: string
          consolidation_end_date?: string | null
          consolidation_start_date?: string | null
          consolidator_id?: string | null
          contact_date?: string | null
          contact_evaluation?: string | null
          contact_made?: boolean | null
          contact_reason?: string | null
          created_at?: string | null
          created_by?: string | null
          decision_date?: string | null
          first_visit_date?: string | null
          id?: string
          last_visit_date?: string | null
          member_id: string
          notes?: string | null
          stage?: string
          status?: string | null
          updated_at?: string | null
          visit_count?: number
          visit_date?: string | null
        }
        Update: {
          baptism_date?: string | null
          cell_integration_date?: string | null
          church_id?: string
          consolidation_end_date?: string | null
          consolidation_start_date?: string | null
          consolidator_id?: string | null
          contact_date?: string | null
          contact_evaluation?: string | null
          contact_made?: boolean | null
          contact_reason?: string | null
          created_at?: string | null
          created_by?: string | null
          decision_date?: string | null
          first_visit_date?: string | null
          id?: string
          last_visit_date?: string | null
          member_id?: string
          notes?: string | null
          stage?: string
          status?: string | null
          updated_at?: string | null
          visit_count?: number
          visit_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consolidation_records_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_records_consolidator_id_fkey"
            columns: ["consolidator_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lesson_progress: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          created_at: string | null
          id: string
          lesson_id: string
          user_id: string
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          course_id: string
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          lesson_order: number
          title: string
          video_type: string | null
          video_url: string | null
        }
        Insert: {
          course_id: string
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          lesson_order?: number
          title: string
          video_type?: string | null
          video_url?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          lesson_order?: number
          title?: string
          video_type?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_quiz_attempts: {
        Row: {
          answers: Json
          attempted_at: string | null
          id: string
          passed: boolean | null
          quiz_id: string
          score: number | null
          user_id: string
        }
        Insert: {
          answers?: Json
          attempted_at?: string | null
          id?: string
          passed?: boolean | null
          quiz_id: string
          score?: number | null
          user_id: string
        }
        Update: {
          answers?: Json
          attempted_at?: string | null
          id?: string
          passed?: boolean | null
          quiz_id?: string
          score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "course_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      course_quiz_questions: {
        Row: {
          id: string
          options: Json | null
          points: number | null
          question: string
          question_order: number | null
          question_type: string
          quiz_id: string
        }
        Insert: {
          id?: string
          options?: Json | null
          points?: number | null
          question: string
          question_order?: number | null
          question_type?: string
          quiz_id: string
        }
        Update: {
          id?: string
          options?: Json | null
          points?: number | null
          question?: string
          question_order?: number | null
          question_type?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "course_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      course_quizzes: {
        Row: {
          course_id: string
          created_at: string | null
          id: string
          passing_score: number | null
          title: string
        }
        Insert: {
          course_id: string
          created_at?: string | null
          id?: string
          passing_score?: number | null
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string | null
          id?: string
          passing_score?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_quizzes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_session_attendance: {
        Row: {
          created_at: string
          id: string
          member_id: string
          present: boolean
          session_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          present?: boolean
          session_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          present?: boolean
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_session_attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_session_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "course_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      course_sessions: {
        Row: {
          course_id: string
          created_at: string
          created_by: string | null
          id: string
          lesson_id: string | null
          notes: string | null
          session_date: string
          teacher_id: string | null
        }
        Insert: {
          course_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          lesson_id?: string | null
          notes?: string | null
          session_date: string
          teacher_id?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lesson_id?: string | null
          notes?: string | null
          session_date?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_sessions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_sessions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      course_students: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          course_id: string
          enrolled_at: string
          id: string
          member_id: string
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          course_id: string
          enrolled_at?: string
          id?: string
          member_id: string
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          course_id?: string
          enrolled_at?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_students_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_students_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          church_id: string
          cover_image_url: string | null
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean
          name: string
          network_id: string | null
          show_in_app: boolean
          start_date: string | null
          teacher_id: string | null
          track: string | null
        }
        Insert: {
          church_id: string
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean
          name: string
          network_id?: string | null
          show_in_app?: boolean
          start_date?: string | null
          teacher_id?: string | null
          track?: string | null
        }
        Update: {
          church_id?: string
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean
          name?: string
          network_id?: string | null
          show_in_app?: boolean
          start_date?: string | null
          teacher_id?: string | null
          track?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_network_id_fkey"
            columns: ["network_id"]
            isOneToOne: false
            referencedRelation: "ministries_network"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      devotional_progress: {
        Row: {
          church_id: string
          completed: boolean
          completed_at: string
          devotional_date: string
          id: string
          user_id: string
        }
        Insert: {
          church_id: string
          completed?: boolean
          completed_at?: string
          devotional_date: string
          id?: string
          user_id: string
        }
        Update: {
          church_id?: string
          completed?: boolean
          completed_at?: string
          devotional_date?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "devotional_progress_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      devotionals: {
        Row: {
          application: string | null
          bible_reference: string | null
          church_id: string
          content: string
          created_at: string
          created_by: string | null
          devotional_date: string
          id: string
          prayer: string | null
          title: string
          updated_at: string
        }
        Insert: {
          application?: string | null
          bible_reference?: string | null
          church_id: string
          content: string
          created_at?: string
          created_by?: string | null
          devotional_date: string
          id?: string
          prayer?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          application?: string | null
          bible_reference?: string | null
          church_id?: string
          content?: string
          created_at?: string
          created_by?: string | null
          devotional_date?: string
          id?: string
          prayer?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "devotionals_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      discipleship_logs: {
        Row: {
          church_id: string
          created_at: string
          created_by: string | null
          description: string
          discipleship_id: string
          id: string
          log_date: string
        }
        Insert: {
          church_id: string
          created_at?: string
          created_by?: string | null
          description: string
          discipleship_id: string
          id?: string
          log_date?: string
        }
        Update: {
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          discipleship_id?: string
          id?: string
          log_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "discipleship_logs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discipleship_logs_discipleship_id_fkey"
            columns: ["discipleship_id"]
            isOneToOne: false
            referencedRelation: "discipleships"
            referencedColumns: ["id"]
          },
        ]
      }
      discipleships: {
        Row: {
          church_id: string
          created_at: string
          created_by: string | null
          disciple_id: string
          discipler_id: string | null
          end_date: string | null
          id: string
          notes: string | null
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          church_id: string
          created_at?: string
          created_by?: string | null
          disciple_id: string
          discipler_id?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          church_id?: string
          created_at?: string
          created_by?: string | null
          disciple_id?: string
          discipler_id?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discipleships_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discipleships_disciple_id_fkey"
            columns: ["disciple_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discipleships_discipler_id_fkey"
            columns: ["discipler_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registrations: {
        Row: {
          confirmed: boolean | null
          event_id: string
          id: string
          member_id: string
          registered_at: string
        }
        Insert: {
          confirmed?: boolean | null
          event_id: string
          id?: string
          member_id: string
          registered_at?: string
        }
        Update: {
          confirmed?: boolean | null
          event_id?: string
          id?: string
          member_id?: string
          registered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_registrations_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          church_id: string
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string
          event_time: string | null
          id: string
          is_public: boolean
          location: string | null
          max_participants: number | null
          title: string
        }
        Insert: {
          church_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date: string
          event_time?: string | null
          id?: string
          is_public?: boolean
          location?: string | null
          max_participants?: number | null
          title: string
        }
        Update: {
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          event_time?: string | null
          id?: string
          is_public?: boolean
          location?: string | null
          max_participants?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_accounts: {
        Row: {
          account_type: string
          bank_name: string | null
          church_id: string
          created_at: string | null
          current_balance: number | null
          id: string
          initial_balance: number | null
          is_active: boolean | null
          ministry_id: string | null
          name: string
          network: string | null
          updated_at: string | null
        }
        Insert: {
          account_type: string
          bank_name?: string | null
          church_id: string
          created_at?: string | null
          current_balance?: number | null
          id?: string
          initial_balance?: number | null
          is_active?: boolean | null
          ministry_id?: string | null
          name: string
          network?: string | null
          updated_at?: string | null
        }
        Update: {
          account_type?: string
          bank_name?: string | null
          church_id?: string
          created_at?: string | null
          current_balance?: number | null
          id?: string
          initial_balance?: number | null
          is_active?: boolean | null
          ministry_id?: string | null
          name?: string
          network?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_accounts_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_accounts_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_campaigns: {
        Row: {
          church_id: string
          created_at: string | null
          current_amount: number | null
          description: string | null
          end_date: string | null
          goal_amount: number | null
          id: string
          is_active: boolean | null
          name: string
          start_date: string | null
          updated_at: string | null
        }
        Insert: {
          church_id: string
          created_at?: string | null
          current_amount?: number | null
          description?: string | null
          end_date?: string | null
          goal_amount?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          start_date?: string | null
          updated_at?: string | null
        }
        Update: {
          church_id?: string
          created_at?: string | null
          current_amount?: number | null
          description?: string | null
          end_date?: string | null
          goal_amount?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          start_date?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_campaigns_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_categories: {
        Row: {
          church_id: string
          color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          is_system: boolean
          name: string
          sort_order: number
          type: string
          updated_at: string
        }
        Insert: {
          church_id: string
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          name: string
          sort_order?: number
          type: string
          updated_at?: string
        }
        Update: {
          church_id?: string
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          name?: string
          sort_order?: number
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_categories_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_payables: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string | null
          church_id: string
          created_at: string
          created_by: string | null
          description: string
          due_date: string
          id: string
          installment_group_id: string | null
          installment_number: number | null
          installment_total: number | null
          notes: string | null
          paid_at: string | null
          paid_transaction_id: string | null
          parent_payable_id: string | null
          recurrence: string
          recurrence_interval_days: number | null
          status: string
          updated_at: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category_id?: string | null
          church_id: string
          created_at?: string
          created_by?: string | null
          description: string
          due_date: string
          id?: string
          installment_group_id?: string | null
          installment_number?: number | null
          installment_total?: number | null
          notes?: string | null
          paid_at?: string | null
          paid_transaction_id?: string | null
          parent_payable_id?: string | null
          recurrence?: string
          recurrence_interval_days?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string
          id?: string
          installment_group_id?: string | null
          installment_number?: number | null
          installment_total?: number | null
          notes?: string | null
          paid_at?: string | null
          paid_transaction_id?: string | null
          parent_payable_id?: string | null
          recurrence?: string
          recurrence_interval_days?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_payables_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_payables_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "financial_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_payables_paid_transaction_id_fkey"
            columns: ["paid_transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_payables_parent_payable_id_fkey"
            columns: ["parent_payable_id"]
            isOneToOne: false
            referencedRelation: "financial_payables"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_percentages: {
        Row: {
          base: string
          church_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          percentage: number
          updated_at: string
        }
        Insert: {
          base?: string
          church_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          percentage: number
          updated_at?: string
        }
        Update: {
          base?: string
          church_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      financial_transactions: {
        Row: {
          account_id: string | null
          amount: number
          campaign_id: string | null
          category_id: string | null
          church_id: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          is_transfer: boolean
          member_id: string | null
          notes: string | null
          payment_method: string | null
          reference_number: string | null
          transaction_date: string
          type: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          campaign_id?: string | null
          category_id?: string | null
          church_id: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          is_transfer?: boolean
          member_id?: string | null
          notes?: string | null
          payment_method?: string | null
          reference_number?: string | null
          transaction_date: string
          type: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          campaign_id?: string | null
          category_id?: string | null
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_transfer?: boolean
          member_id?: string | null
          notes?: string | null
          payment_method?: string | null
          reference_number?: string | null
          transaction_date?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "financial_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "financial_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transfers: {
        Row: {
          amount: number
          church_id: string
          created_at: string
          created_by: string | null
          description: string | null
          from_account_id: string
          id: string
          in_transaction_id: string | null
          out_transaction_id: string | null
          to_account_id: string
          transfer_date: string
        }
        Insert: {
          amount: number
          church_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          from_account_id: string
          id?: string
          in_transaction_id?: string | null
          out_transaction_id?: string | null
          to_account_id: string
          transfer_date?: string
        }
        Update: {
          amount?: number
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          from_account_id?: string
          id?: string
          in_transaction_id?: string | null
          out_transaction_id?: string | null
          to_account_id?: string
          transfer_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transfers_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transfers_in_transaction_id_fkey"
            columns: ["in_transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transfers_out_transaction_id_fkey"
            columns: ["out_transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transfers_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          cell_ids: string[] | null
          church_id: string
          congregation_id: string | null
          created_at: string
          email: string | null
          expires_at: string
          full_name: string | null
          id: string
          invited_by: string
          member_id: string | null
          permissions: string[] | null
          role: Database["public"]["Enums"]["app_role"]
          roles: string[] | null
          status: string
          token: string
          used_at: string | null
        }
        Insert: {
          cell_ids?: string[] | null
          church_id: string
          congregation_id?: string | null
          created_at?: string
          email?: string | null
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by: string
          member_id?: string | null
          permissions?: string[] | null
          role: Database["public"]["Enums"]["app_role"]
          roles?: string[] | null
          status?: string
          token?: string
          used_at?: string | null
        }
        Update: {
          cell_ids?: string[] | null
          church_id?: string
          congregation_id?: string | null
          created_at?: string
          email?: string | null
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by?: string
          member_id?: string | null
          permissions?: string[] | null
          role?: Database["public"]["Enums"]["app_role"]
          roles?: string[] | null
          status?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      kids_studies: {
        Row: {
          age_group: string | null
          church_id: string
          created_at: string
          created_by_member_id: string | null
          description: string | null
          file_url: string | null
          id: string
          study_date: string | null
          suggestions: Json | null
          title: string
          updated_at: string
        }
        Insert: {
          age_group?: string | null
          church_id: string
          created_at?: string
          created_by_member_id?: string | null
          description?: string | null
          file_url?: string | null
          id?: string
          study_date?: string | null
          suggestions?: Json | null
          title: string
          updated_at?: string
        }
        Update: {
          age_group?: string | null
          church_id?: string
          created_at?: string
          created_by_member_id?: string | null
          description?: string | null
          file_url?: string | null
          id?: string
          study_date?: string | null
          suggestions?: Json | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kids_studies_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kids_studies_created_by_member_id_fkey"
            columns: ["created_by_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_alerts: {
        Row: {
          alert_type: string
          church_id: string
          created_at: string
          id: string
          is_read: boolean | null
          member_id: string
          message: string | null
        }
        Insert: {
          alert_type: string
          church_id: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          member_id: string
          message?: string | null
        }
        Update: {
          alert_type?: string
          church_id?: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          member_id?: string
          message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_alerts_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_alerts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          address: string | null
          age_group: string | null
          baptism_date: string | null
          baptism_location: string | null
          birth_date: string | null
          church_id: string
          city: string | null
          congregation_id: string | null
          conversion_date: string | null
          created_at: string | null
          email: string | null
          first_visit_date: string | null
          full_name: string
          gender: string | null
          id: string
          inactivity_reason: string | null
          is_active: boolean
          is_baptized: boolean
          last_attendance_date: string | null
          marital_status: string | null
          neighborhood: string | null
          network: string | null
          notes: string | null
          origin_type: string
          pastoral_notes: string | null
          phone: string | null
          photo_url: string | null
          role: string | null
          spiritual_status: string | null
          state: string | null
          updated_at: string | null
          user_id: string | null
          wedding_date: string | null
        }
        Insert: {
          address?: string | null
          age_group?: string | null
          baptism_date?: string | null
          baptism_location?: string | null
          birth_date?: string | null
          church_id: string
          city?: string | null
          congregation_id?: string | null
          conversion_date?: string | null
          created_at?: string | null
          email?: string | null
          first_visit_date?: string | null
          full_name: string
          gender?: string | null
          id?: string
          inactivity_reason?: string | null
          is_active?: boolean
          is_baptized?: boolean
          last_attendance_date?: string | null
          marital_status?: string | null
          neighborhood?: string | null
          network?: string | null
          notes?: string | null
          origin_type?: string
          pastoral_notes?: string | null
          phone?: string | null
          photo_url?: string | null
          role?: string | null
          spiritual_status?: string | null
          state?: string | null
          updated_at?: string | null
          user_id?: string | null
          wedding_date?: string | null
        }
        Update: {
          address?: string | null
          age_group?: string | null
          baptism_date?: string | null
          baptism_location?: string | null
          birth_date?: string | null
          church_id?: string
          city?: string | null
          congregation_id?: string | null
          conversion_date?: string | null
          created_at?: string | null
          email?: string | null
          first_visit_date?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          inactivity_reason?: string | null
          is_active?: boolean
          is_baptized?: boolean
          last_attendance_date?: string | null
          marital_status?: string | null
          neighborhood?: string | null
          network?: string | null
          notes?: string | null
          origin_type?: string
          pastoral_notes?: string | null
          phone?: string | null
          photo_url?: string | null
          role?: string | null
          spiritual_status?: string | null
          state?: string | null
          updated_at?: string | null
          user_id?: string | null
          wedding_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_church_fk"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_congregation_fk"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      ministries: {
        Row: {
          church_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          leader_id: string | null
          name: string
        }
        Insert: {
          church_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          leader_id?: string | null
          name: string
        }
        Update: {
          church_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          leader_id?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministries_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministries_leader_id_fkey"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      ministries_network: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          slug: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ministry_role_members: {
        Row: {
          church_id: string
          created_at: string
          id: string
          is_active: boolean
          member_id: string
          ministry_role_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          member_id: string
          ministry_role_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          member_id?: string
          ministry_role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministry_role_members_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_role_members_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_role_members_ministry_role_id_fkey"
            columns: ["ministry_role_id"]
            isOneToOne: false
            referencedRelation: "ministry_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_roles: {
        Row: {
          church_id: string
          created_at: string
          icon: string | null
          id: string
          ministry_id: string
          name: string
          sort_order: number | null
        }
        Insert: {
          church_id: string
          created_at?: string
          icon?: string | null
          id?: string
          ministry_id: string
          name: string
          sort_order?: number | null
        }
        Update: {
          church_id?: string
          created_at?: string
          icon?: string | null
          id?: string
          ministry_id?: string
          name?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ministry_roles_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_roles_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_schedules: {
        Row: {
          created_at: string
          event_date: string
          event_name: string
          id: string
          ministry_id: string
          notes: string | null
        }
        Insert: {
          created_at?: string
          event_date: string
          event_name: string
          id?: string
          ministry_id: string
          notes?: string | null
        }
        Update: {
          created_at?: string
          event_date?: string
          event_name?: string
          id?: string
          ministry_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ministry_schedules_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_volunteers: {
        Row: {
          id: string
          joined_at: string
          member_id: string
          ministry_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          member_id: string
          ministry_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          member_id?: string
          ministry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministry_volunteers_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_volunteers_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      network_announcements: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          end_date: string | null
          expires_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          network_id: string
          start_date: string | null
          title: string
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          network_id: string
          start_date?: string | null
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          network_id?: string
          start_date?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "network_announcements_network_id_fkey"
            columns: ["network_id"]
            isOneToOne: false
            referencedRelation: "ministries_network"
            referencedColumns: ["id"]
          },
        ]
      }
      pastoral_appointments: {
        Row: {
          appointment_date: string
          appointment_time: string | null
          appointment_type: string
          church_id: string
          created_at: string
          created_by: string | null
          description: string | null
          end_time: string | null
          id: string
          member_id: string | null
          notes: string | null
          responsible_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          appointment_date?: string
          appointment_time?: string | null
          appointment_type?: string
          church_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_time?: string | null
          id?: string
          member_id?: string | null
          notes?: string | null
          responsible_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string | null
          appointment_type?: string
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_time?: string | null
          id?: string
          member_id?: string | null
          notes?: string | null
          responsible_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pastoral_appointments_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_appointments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_appointments_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      pastoral_counseling: {
        Row: {
          church_id: string
          counselor_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_private: boolean
          member_id: string | null
          notes: string | null
          session_date: string
          session_type: string
          updated_at: string
        }
        Insert: {
          church_id: string
          counselor_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_private?: boolean
          member_id?: string | null
          notes?: string | null
          session_date?: string
          session_type?: string
          updated_at?: string
        }
        Update: {
          church_id?: string
          counselor_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_private?: boolean
          member_id?: string | null
          notes?: string | null
          session_date?: string
          session_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pastoral_counseling_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_counseling_counselor_id_fkey"
            columns: ["counselor_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_counseling_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      pastoral_notes: {
        Row: {
          church_id: string
          content: string
          created_at: string
          created_by: string | null
          id: string
          member_id: string | null
          note_type: string
          title: string
          updated_at: string
        }
        Insert: {
          church_id: string
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string | null
          note_type?: string
          title?: string
          updated_at?: string
        }
        Update: {
          church_id?: string
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string | null
          note_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pastoral_notes_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_notes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      pastoral_visits: {
        Row: {
          church_id: string
          created_at: string
          created_by: string | null
          id: string
          member_id: string | null
          notes: string | null
          reason: string | null
          updated_at: string
          visit_date: string
          visitor_id: string | null
        }
        Insert: {
          church_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string | null
          notes?: string | null
          reason?: string | null
          updated_at?: string
          visit_date?: string
          visitor_id?: string | null
        }
        Update: {
          church_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string | null
          notes?: string | null
          reason?: string | null
          updated_at?: string
          visit_date?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pastoral_visits_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_visits_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastoral_visits_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_users: {
        Row: {
          birth_date: string | null
          church_id: string
          congregation_id: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          linked_member_id: string | null
          phone: string | null
          status: string
          tipo: string
          user_id: string | null
        }
        Insert: {
          birth_date?: string | null
          church_id: string
          congregation_id?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          linked_member_id?: string | null
          phone?: string | null
          status?: string
          tipo?: string
          user_id?: string | null
        }
        Update: {
          birth_date?: string | null
          church_id?: string
          congregation_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          linked_member_id?: string | null
          phone?: string | null
          status?: string
          tipo?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pending_users_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_users_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_users_linked_member_id_fkey"
            columns: ["linked_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_requests: {
        Row: {
          category: string | null
          church_id: string
          contact: string | null
          created_at: string
          description: string | null
          id: string
          is_anonymous: boolean | null
          is_public: boolean | null
          member_name: string | null
          status: string | null
          title: string
          updated_at: string
          urgency: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          church_id: string
          contact?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_anonymous?: boolean | null
          is_public?: boolean | null
          member_name?: string | null
          status?: string | null
          title: string
          updated_at?: string
          urgency?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          church_id?: string
          contact?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_anonymous?: boolean | null
          is_public?: boolean | null
          member_name?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          urgency?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prayer_requests_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          church_id: string | null
          congregation_id: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          hide_financial: boolean
          id: string
          is_linked: boolean
          member_id: string | null
          ministry_network_id: string | null
          phone: string | null
          registration_status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          church_id?: string | null
          congregation_id?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          hide_financial?: boolean
          id?: string
          is_linked?: boolean
          member_id?: string | null
          ministry_network_id?: string | null
          phone?: string | null
          registration_status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          church_id?: string | null
          congregation_id?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          hide_financial?: boolean
          id?: string
          is_linked?: boolean
          member_id?: string | null
          ministry_network_id?: string | null
          phone?: string | null
          registration_status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_church_fk"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_congregation_fk"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_member_fk"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_ministry_network_id_fkey"
            columns: ["ministry_network_id"]
            isOneToOne: false
            referencedRelation: "ministries_network"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          church_id: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          church_id: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          church_id?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      reminders: {
        Row: {
          assigned_to: string | null
          church_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          is_completed: boolean
          member_id: string | null
          reminder_type: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          church_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_completed?: boolean
          member_id?: string | null
          reminder_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          church_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_completed?: boolean
          member_id?: string | null
          reminder_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminders_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_songs: {
        Row: {
          church_id: string
          created_at: string
          id: string
          order_index: number
          schedule_id: string
          song_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          id?: string
          order_index?: number
          schedule_id: string
          song_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          id?: string
          order_index?: number
          schedule_id?: string
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_songs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_songs_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "ministry_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "worship_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_volunteers: {
        Row: {
          confirmed: boolean | null
          id: string
          member_id: string
          role: string | null
          schedule_id: string
        }
        Insert: {
          confirmed?: boolean | null
          id?: string
          member_id: string
          role?: string | null
          schedule_id: string
        }
        Update: {
          confirmed?: boolean | null
          id?: string
          member_id?: string
          role?: string | null
          schedule_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_volunteers_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_volunteers_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "ministry_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      sermon_outlines: {
        Row: {
          base_text: string | null
          church_id: string
          content: string | null
          created_at: string
          created_by: string | null
          id: string
          sermon_date: string | null
          tags: string[] | null
          theme: string | null
          title: string
          updated_at: string
        }
        Insert: {
          base_text?: string | null
          church_id: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          sermon_date?: string | null
          tags?: string[] | null
          theme?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          base_text?: string | null
          church_id?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          sermon_date?: string | null
          tags?: string[] | null
          theme?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sermon_outlines_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_error_log: {
        Row: {
          created_at: string
          id: number
          message: string | null
          sqlstate: string | null
          stage: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: number
          message?: string | null
          sqlstate?: string | null
          stage?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          message?: string | null
          sqlstate?: string | null
          stage?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      spiritual_history: {
        Row: {
          church_id: string
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string
          event_type: string
          id: string
          member_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          event_type: string
          id?: string
          member_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          event_type?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spiritual_history_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spiritual_history_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          asaas_customer_id: string | null
          asaas_payment_id: string | null
          church_id: string
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          due_date: string | null
          email: string | null
          grace_period_days: number
          id: string
          is_gift: boolean
          payment_method: string | null
          plan: string
          price_id: string | null
          provider: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial: boolean
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          asaas_customer_id?: string | null
          asaas_payment_id?: string | null
          church_id: string
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          due_date?: string | null
          email?: string | null
          grace_period_days?: number
          id?: string
          is_gift?: boolean
          payment_method?: string | null
          plan?: string
          price_id?: string | null
          provider?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial?: boolean
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          asaas_customer_id?: string | null
          asaas_payment_id?: string | null
          church_id?: string
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          due_date?: string | null
          email?: string | null
          grace_period_days?: number
          id?: string
          is_gift?: boolean
          payment_method?: string | null
          plan?: string
          price_id?: string | null
          provider?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial?: boolean
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: true
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      system_admins: {
        Row: {
          active: boolean
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      user_features: {
        Row: {
          ai_enabled: boolean
          church_id: string
          id: string
          user_id: string
        }
        Insert: {
          ai_enabled?: boolean
          church_id: string
          id?: string
          user_id: string
        }
        Update: {
          ai_enabled?: boolean
          church_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_features_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          church_id: string
          created_at: string
          id: string
          permissions: string[] | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          id?: string
          permissions?: string[] | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          id?: string
          permissions?: string[] | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      worship_set_songs: {
        Row: {
          church_id: string
          created_at: string
          id: string
          notes: string | null
          order_index: number
          played_key_override: string | null
          song_id: string
          worship_set_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          id?: string
          notes?: string | null
          order_index?: number
          played_key_override?: string | null
          song_id: string
          worship_set_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          order_index?: number
          played_key_override?: string | null
          song_id?: string
          worship_set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worship_set_songs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worship_set_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "worship_songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worship_set_songs_worship_set_id_fkey"
            columns: ["worship_set_id"]
            isOneToOne: false
            referencedRelation: "worship_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      worship_sets: {
        Row: {
          church_id: string
          created_at: string
          created_by_member_id: string | null
          date: string
          id: string
          ministry_id: string
          title: string
        }
        Insert: {
          church_id: string
          created_at?: string
          created_by_member_id?: string | null
          date: string
          id?: string
          ministry_id: string
          title: string
        }
        Update: {
          church_id?: string
          created_at?: string
          created_by_member_id?: string | null
          date?: string
          id?: string
          ministry_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "worship_sets_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worship_sets_created_by_member_id_fkey"
            columns: ["created_by_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worship_sets_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      worship_songs: {
        Row: {
          artist: string | null
          audio_url: string | null
          bpm: number | null
          chord_url: string | null
          church_id: string
          created_at: string
          id: string
          is_active: boolean
          key_signature: string | null
          tags: string[] | null
          title: string
        }
        Insert: {
          artist?: string | null
          audio_url?: string | null
          bpm?: number | null
          chord_url?: string | null
          church_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          key_signature?: string | null
          tags?: string[] | null
          title: string
        }
        Update: {
          artist?: string | null
          audio_url?: string | null
          bpm?: number | null
          chord_url?: string | null
          church_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          key_signature?: string | null
          tags?: string[] | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "worship_songs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation:
        | { Args: { p_token: string }; Returns: Json }
        | { Args: { p_token: string; p_user_id: string }; Returns: Json }
      aceitar_convite:
        | { Args: { p_token: string }; Returns: Json }
        | { Args: { p_token: string; p_user_id: string }; Returns: Json }
      create_account_transfer: {
        Args: {
          p_amount: number
          p_church_id: string
          p_date: string
          p_description: string
          p_from_account_id: string
          p_to_account_id: string
        }
        Returns: string
      }
      delete_church_cascade: { Args: { p_church_id: string }; Returns: Json }
      enable_ai_trial: {
        Args: { p_church_id: string; p_trial_days?: number }
        Returns: undefined
      }
      find_user_by_email: {
        Args: { p_email: string }
        Returns: {
          church_id: string
          email: string
          full_name: string
          ministry_network_id: string
          user_id: string
        }[]
      }
      get_current_church_id: { Args: never; Returns: string }
      get_my_roles: {
        Args: never
        Returns: {
          role: string
        }[]
      }
      has_role: { Args: { role_name: string }; Returns: boolean }
      is_super_admin: { Args: never; Returns: boolean }
      mark_expired_trials: { Args: never; Returns: number }
      mark_invitation_used: { Args: { p_token: string }; Returns: undefined }
      reissue_invitation: {
        Args: {
          p_church_id: string
          p_congregation_id?: string
          p_email: string
          p_full_name: string
          p_invited_by?: string
          p_member_id?: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: {
          cell_ids: string[] | null
          church_id: string
          congregation_id: string | null
          created_at: string
          email: string | null
          expires_at: string
          full_name: string | null
          id: string
          invited_by: string
          member_id: string | null
          permissions: string[] | null
          role: Database["public"]["Enums"]["app_role"]
          roles: string[] | null
          status: string
          token: string
          used_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "invitations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reset_module_data: {
        Args: { p_church_id: string; p_module: string }
        Returns: Json
      }
      safe_delete_member: { Args: { p_member_id: string }; Returns: Json }
      setup_new_church: {
        Args: { _church_name: string; _email: string; _full_name: string }
        Returns: Json
      }
      user_belongs_to_church: { Args: { _church_id: string }; Returns: boolean }
      user_has_permission: { Args: { _module: string }; Returns: boolean }
      user_is_church_admin: { Args: { _church_id: string }; Returns: boolean }
      user_leads_cell: { Args: { _cell_id: string }; Returns: boolean }
      validate_invitation: {
        Args: { p_token: string }
        Returns: {
          church_id: string
          congregation_id: string
          email: string
          expires_at: string
          full_name: string
          id: string
          member_id: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          used_at: string
        }[]
      }
    }
    Enums: {
      app_role:
        | "pastor"
        | "tesoureiro"
        | "secretario"
        | "lider_celula"
        | "lider_ministerio"
        | "consolidacao"
        | "membro"
        | "network_admin"
        | "network_finance"
      spiritual_status:
        | "visitante"
        | "novo_convertido"
        | "frequentador"
        | "membro"
        | "lider"
        | "pastor"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: [
        "pastor",
        "tesoureiro",
        "secretario",
        "lider_celula",
        "lider_ministerio",
        "consolidacao",
        "membro",
        "network_admin",
        "network_finance",
      ],
      spiritual_status: [
        "visitante",
        "novo_convertido",
        "frequentador",
        "membro",
        "lider",
        "pastor",
      ],
    },
  },
} as const
