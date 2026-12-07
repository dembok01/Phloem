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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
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
  public: {
    Tables: {
      activity_events: {
        Row: {
          actor_id: string | null
          at: string
          day_key: string
          id: string
          kind: string
          member_id: string
          meta: Json
        }
        Insert: {
          actor_id?: string | null
          at?: string
          day_key?: string
          id?: string
          kind: string
          member_id: string
          meta?: Json
        }
        Update: {
          actor_id?: string | null
          at?: string
          day_key?: string
          id?: string
          kind?: string
          member_id?: string
          meta?: Json
        }
        Relationships: [
          {
            foreignKeyName: "activity_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_events_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          active: boolean
          assigned_at: string
          assigned_by: string | null
          care_role: Database["public"]["Enums"]["care_role"]
          care_user_id: string
          id: string
          member_id: string
          unassigned_at: string | null
        }
        Insert: {
          active?: boolean
          assigned_at?: string
          assigned_by?: string | null
          care_role: Database["public"]["Enums"]["care_role"]
          care_user_id: string
          id?: string
          member_id: string
          unassigned_at?: string | null
        }
        Update: {
          active?: boolean
          assigned_at?: string
          assigned_by?: string | null
          care_role?: Database["public"]["Enums"]["care_role"]
          care_user_id?: string
          id?: string
          member_id?: string
          unassigned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_care_user_id_fkey"
            columns: ["care_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: number
          meta: Json | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: never
          meta?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          meta?: Json | null
        }
        Relationships: []
      }
      checkin_links: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          last_used_at: string | null
          member_id: string
          revoked_at: string | null
          token: string
          uses: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          last_used_at?: string | null
          member_id: string
          revoked_at?: string | null
          token?: string
          uses?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          last_used_at?: string | null
          member_id?: string
          revoked_at?: string | null
          token?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkin_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_links_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          completed_at: string | null
          coordinator_notes: string | null
          created_at: string
          cycle_id: string | null
          id: string
          marked_done_by: string | null
          meeting_link: string | null
          meeting_status: Database["public"]["Enums"]["meeting_status"]
          member_id: string
          mode: Database["public"]["Enums"]["consult_mode"] | null
          report_closed_at: string | null
          report_closed_by: string | null
          report_closed_note: string | null
          report_closed_reason: string | null
          report_file_name: string | null
          report_status: Database["public"]["Enums"]["submit_status"]
          report_uploaded_at: string | null
          report_uploaded_by: string | null
          scheduled_at: string | null
          type: Database["public"]["Enums"]["care_role"]
        }
        Insert: {
          completed_at?: string | null
          coordinator_notes?: string | null
          created_at?: string
          cycle_id?: string | null
          id?: string
          marked_done_by?: string | null
          meeting_link?: string | null
          meeting_status?: Database["public"]["Enums"]["meeting_status"]
          member_id: string
          mode?: Database["public"]["Enums"]["consult_mode"] | null
          report_closed_at?: string | null
          report_closed_by?: string | null
          report_closed_note?: string | null
          report_closed_reason?: string | null
          report_file_name?: string | null
          report_status?: Database["public"]["Enums"]["submit_status"]
          report_uploaded_at?: string | null
          report_uploaded_by?: string | null
          scheduled_at?: string | null
          type: Database["public"]["Enums"]["care_role"]
        }
        Update: {
          completed_at?: string | null
          coordinator_notes?: string | null
          created_at?: string
          cycle_id?: string | null
          id?: string
          marked_done_by?: string | null
          meeting_link?: string | null
          meeting_status?: Database["public"]["Enums"]["meeting_status"]
          member_id?: string
          mode?: Database["public"]["Enums"]["consult_mode"] | null
          report_closed_at?: string | null
          report_closed_by?: string | null
          report_closed_note?: string | null
          report_closed_reason?: string | null
          report_file_name?: string | null
          report_status?: Database["public"]["Enums"]["submit_status"]
          report_uploaded_at?: string | null
          report_uploaded_by?: string | null
          scheduled_at?: string | null
          type?: Database["public"]["Enums"]["care_role"]
        }
        Relationships: [
          {
            foreignKeyName: "consultations_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_marked_done_by_fkey"
            columns: ["marked_done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_report_closed_by_fkey"
            columns: ["report_closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_report_uploaded_by_fkey"
            columns: ["report_uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cycles: {
        Row: {
          end_date: string
          id: string
          number: number
          package_id: string
          start_date: string
          status: Database["public"]["Enums"]["cycle_status"]
        }
        Insert: {
          end_date: string
          id?: string
          number: number
          package_id: string
          start_date: string
          status?: Database["public"]["Enums"]["cycle_status"]
        }
        Update: {
          end_date?: string
          id?: string
          number?: number
          package_id?: string
          start_date?: string
          status?: Database["public"]["Enums"]["cycle_status"]
        }
        Relationships: [
          {
            foreignKeyName: "cycles_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      form_responses: {
        Row: {
          answers: Json
          consultation_id: string | null
          created_at: string
          cycle_id: string | null
          id: string
          member_id: string
          respondent_id: string | null
          submitted_at: string | null
          supersedes: string | null
          template_id: string
        }
        Insert: {
          answers?: Json
          consultation_id?: string | null
          created_at?: string
          cycle_id?: string | null
          id?: string
          member_id: string
          respondent_id?: string | null
          submitted_at?: string | null
          supersedes?: string | null
          template_id: string
        }
        Update: {
          answers?: Json
          consultation_id?: string | null
          created_at?: string
          cycle_id?: string | null
          id?: string
          member_id?: string
          respondent_id?: string | null
          submitted_at?: string | null
          supersedes?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "form_responses_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_respondent_id_fkey"
            columns: ["respondent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_supersedes_fkey"
            columns: ["supersedes"]
            isOneToOne: false
            referencedRelation: "form_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "form_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      form_templates: {
        Row: {
          active: boolean
          id: string
          key: string
          schema: Json
          version: number
        }
        Insert: {
          active?: boolean
          id?: string
          key: string
          schema: Json
          version: number
        }
        Update: {
          active?: boolean
          id?: string
          key?: string
          schema?: Json
          version?: number
        }
        Relationships: []
      }
      invites: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          member_id: string | null
          role: Database["public"]["Enums"]["user_role"]
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          member_id?: string | null
          role: Database["public"]["Enums"]["user_role"]
          token?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          member_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      measure_catalog: {
        Row: {
          domain: string
          family_safe: boolean
          higher_is_better: boolean | null
          label: string
          measure_key: string
          sort: number
          unit: string | null
        }
        Insert: {
          domain: string
          family_safe?: boolean
          higher_is_better?: boolean | null
          label: string
          measure_key: string
          sort?: number
          unit?: string | null
        }
        Update: {
          domain?: string
          family_safe?: boolean
          higher_is_better?: boolean | null
          label?: string
          measure_key?: string
          sort?: number
          unit?: string | null
        }
        Relationships: []
      }
      measure_sources: {
        Row: {
          field_id: string
          measure_key: string
          parse: string
          template_key: string
        }
        Insert: {
          field_id: string
          measure_key: string
          parse?: string
          template_key: string
        }
        Update: {
          field_id?: string
          measure_key?: string
          parse?: string
          template_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "measure_sources_measure_key_fkey"
            columns: ["measure_key"]
            isOneToOne: false
            referencedRelation: "measure_catalog"
            referencedColumns: ["measure_key"]
          },
        ]
      }
      member_case_events: {
        Row: {
          actor_id: string | null
          at: string
          case_id: string
          id: string
          kind: string
          ref_id: string | null
          ref_type: string | null
          summary: string
        }
        Insert: {
          actor_id?: string | null
          at?: string
          case_id: string
          id?: string
          kind: string
          ref_id?: string | null
          ref_type?: string | null
          summary: string
        }
        Update: {
          actor_id?: string | null
          at?: string
          case_id?: string
          id?: string
          kind?: string
          ref_id?: string | null
          ref_type?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_case_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "member_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      member_cases: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          member_id: string
          opened_at: string
          opened_by: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          share_with_caregiver: boolean
          source_report: string | null
          status: string
          title: string
        }
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          member_id: string
          opened_at?: string
          opened_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          share_with_caregiver?: boolean
          source_report?: string | null
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          member_id?: string
          opened_at?: string
          opened_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          share_with_caregiver?: boolean
          source_report?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_cases_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_cases_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_cases_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_cases_source_report_fkey"
            columns: ["source_report"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      member_contacts: {
        Row: {
          address: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          member_id: string
          phone: string | null
          pin_code: string | null
          whatsapp: string | null
        }
        Insert: {
          address?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          member_id: string
          phone?: string | null
          pin_code?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          member_id?: string
          phone?: string | null
          pin_code?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_contacts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_documents: {
        Row: {
          category: Database["public"]["Enums"]["document_category"]
          created_at: string
          file_name: string
          id: string
          member_id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          uploaded_by: string | null
        }
        Insert: {
          category?: Database["public"]["Enums"]["document_category"]
          created_at?: string
          file_name: string
          id?: string
          member_id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["document_category"]
          created_at?: string
          file_name?: string
          id?: string
          member_id?: string
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_documents_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_safety: {
        Row: {
          ambulance_phone: string
          bp_or_glucometer: boolean
          consent_at: string
          consent_recorded_by: string | null
          consent_source: string
          hospital_name: string
          hospital_phone: string
          local_contact_eta: string
          local_contact_name: string
          local_contact_phone: string
          local_contact_relation: string
          member_id: string
          private_ambulance_phone: string | null
          someone_home: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ambulance_phone?: string
          bp_or_glucometer: boolean
          consent_at?: string
          consent_recorded_by?: string | null
          consent_source: string
          hospital_name: string
          hospital_phone: string
          local_contact_eta: string
          local_contact_name: string
          local_contact_phone: string
          local_contact_relation: string
          member_id: string
          private_ambulance_phone?: string | null
          someone_home: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ambulance_phone?: string
          bp_or_glucometer?: boolean
          consent_at?: string
          consent_recorded_by?: string | null
          consent_source?: string
          hospital_name?: string
          hospital_phone?: string
          local_contact_eta?: string
          local_contact_name?: string
          local_contact_phone?: string
          local_contact_relation?: string
          member_id?: string
          private_ambulance_phone?: string | null
          someone_home?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_safety_consent_recorded_by_fkey"
            columns: ["consent_recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_safety_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_safety_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          age: number | null
          caregiver_id: string | null
          city: string | null
          country: string | null
          created_at: string
          full_name: string
          gender: string | null
          id: string
          language: string | null
          member_user_id: string | null
          occupation: string | null
          onboarding_video_watched_at: string | null
          photo_path: string | null
          red_flags: Json
          relationship_to_caregiver: string | null
          safety_requested_at: string | null
          safety_requested_by: string | null
          status: Database["public"]["Enums"]["member_status"]
        }
        Insert: {
          age?: number | null
          caregiver_id?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          full_name: string
          gender?: string | null
          id?: string
          language?: string | null
          member_user_id?: string | null
          occupation?: string | null
          onboarding_video_watched_at?: string | null
          photo_path?: string | null
          red_flags?: Json
          relationship_to_caregiver?: string | null
          safety_requested_at?: string | null
          safety_requested_by?: string | null
          status?: Database["public"]["Enums"]["member_status"]
        }
        Update: {
          age?: number | null
          caregiver_id?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          full_name?: string
          gender?: string | null
          id?: string
          language?: string | null
          member_user_id?: string | null
          occupation?: string | null
          onboarding_video_watched_at?: string | null
          photo_path?: string | null
          red_flags?: Json
          relationship_to_caregiver?: string | null
          safety_requested_at?: string | null
          safety_requested_by?: string | null
          status?: Database["public"]["Enums"]["member_status"]
        }
        Relationships: [
          {
            foreignKeyName: "members_caregiver_id_fkey"
            columns: ["caregiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_member_user_id_fkey"
            columns: ["member_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_safety_requested_by_fkey"
            columns: ["safety_requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string | null
          email_sent_at: string | null
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          email_sent_at?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          email_sent_at?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          created_at: string
          duration_months: number
          end_date: string | null
          id: string
          member_id: string
          paused_at: string | null
          psych_override: boolean
          start_date: string | null
          status: Database["public"]["Enums"]["package_status"]
          total_paused_days: number
        }
        Insert: {
          created_at?: string
          duration_months?: number
          end_date?: string | null
          id?: string
          member_id: string
          paused_at?: string | null
          psych_override?: boolean
          start_date?: string | null
          status?: Database["public"]["Enums"]["package_status"]
          total_paused_days?: number
        }
        Update: {
          created_at?: string
          duration_months?: number
          end_date?: string | null
          id?: string
          member_id?: string
          paused_at?: string | null
          psych_override?: boolean
          start_date?: string | null
          status?: Database["public"]["Enums"]["package_status"]
          total_paused_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "packages_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_prefs: Json
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          specialization: string | null
          status: Database["public"]["Enums"]["account_status"]
          whatsapp: string | null
        }
        Insert: {
          created_at?: string
          display_prefs?: Json
          email: string
          full_name: string
          id: string
          phone?: string | null
          role: Database["public"]["Enums"]["user_role"]
          specialization?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          display_prefs?: Json
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          specialization?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          whatsapp?: string | null
        }
        Relationships: []
      }
      renewals: {
        Row: {
          completed_package: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          member_id: string
          note: string | null
          package_id: string
          proposed_at: string
          proposed_by: string | null
          proposed_months: number
          status: string
        }
        Insert: {
          completed_package?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          member_id: string
          note?: string | null
          package_id: string
          proposed_at?: string
          proposed_by?: string | null
          proposed_months: number
          status?: string
        }
        Update: {
          completed_package?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          member_id?: string
          note?: string | null
          package_id?: string
          proposed_at?: string
          proposed_by?: string | null
          proposed_months?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "renewals_completed_package_fkey"
            columns: ["completed_package"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_proposed_by_fkey"
            columns: ["proposed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          consultation_id: string | null
          content: Json
          created_at: string
          created_by: string | null
          cycle_id: string | null
          form_response_id: string | null
          id: string
          member_id: string
          pdf_path: string | null
          share_with_caregiver: boolean
          supersedes: string | null
          type: Database["public"]["Enums"]["report_type"]
          version: number
        }
        Insert: {
          consultation_id?: string | null
          content: Json
          created_at?: string
          created_by?: string | null
          cycle_id?: string | null
          form_response_id?: string | null
          id?: string
          member_id: string
          pdf_path?: string | null
          share_with_caregiver?: boolean
          supersedes?: string | null
          type: Database["public"]["Enums"]["report_type"]
          version?: number
        }
        Update: {
          consultation_id?: string | null
          content?: Json
          created_at?: string
          created_by?: string | null
          cycle_id?: string | null
          form_response_id?: string | null
          id?: string
          member_id?: string
          pdf_path?: string | null
          share_with_caregiver?: boolean
          supersedes?: string | null
          type?: Database["public"]["Enums"]["report_type"]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "reports_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_form_response_id_fkey"
            columns: ["form_response_id"]
            isOneToOne: false
            referencedRelation: "form_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_supersedes_fkey"
            columns: ["supersedes"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_events: {
        Row: {
          clear_note: string | null
          cleared_at: string | null
          cleared_by: string | null
          detail: string | null
          id: string
          kind: string
          member_id: string
          occurred_at: string
          reasons: string[]
          reported_by: string | null
        }
        Insert: {
          clear_note?: string | null
          cleared_at?: string | null
          cleared_by?: string | null
          detail?: string | null
          id?: string
          kind: string
          member_id: string
          occurred_at?: string
          reasons?: string[]
          reported_by?: string | null
        }
        Update: {
          clear_note?: string | null
          cleared_at?: string | null
          cleared_by?: string | null
          detail?: string | null
          id?: string
          kind?: string
          member_id?: string
          occurred_at?: string
          reasons?: string[]
          reported_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "safety_events_cleared_by_fkey"
            columns: ["cleared_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_events_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_events_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_messages: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          thread_id: string
        }
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          thread_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_reads: {
        Row: {
          last_read_at: string
          thread_id: string
          user_id: string
        }
        Insert: {
          last_read_at?: string
          thread_id: string
          user_id: string
        }
        Update: {
          last_read_at?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_reads_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      threads: {
        Row: {
          audience: Database["public"]["Enums"]["care_role"][] | null
          case_id: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          last_message_at: string
          member_id: string
          status: string
          subject: string
        }
        Insert: {
          audience?: Database["public"]["Enums"]["care_role"][] | null
          case_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          last_message_at?: string
          member_id: string
          status?: string
          subject: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["care_role"][] | null
          case_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          last_message_at?: string
          member_id?: string
          status?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "threads_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "member_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "threads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "threads_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _amendable_types: {
        Args: { p_role: Database["public"]["Enums"]["user_role"] }
        Returns: Database["public"]["Enums"]["report_type"][]
      }
      _append_review_to_cases: {
        Args: {
          p_actor: string
          p_answers: Json
          p_cycle_no: number
          p_member: string
          p_report: string
        }
        Returns: number
      }
      _audit: {
        Args: {
          p_action: string
          p_actor: string
          p_entity_id: string
          p_entity_type: string
          p_meta?: Json
        }
        Returns: undefined
      }
      _build_performance: { Args: { p_cycle: string }; Returns: Json }
      _check_upload_file: {
        Args: {
          p_member: string
          p_mime: string
          p_path: string
          p_size: number
        }
        Returns: undefined
      }
      _may_upload_for: {
        Args: {
          p_member: string
          p_role: Database["public"]["Enums"]["care_role"]
        }
        Returns: boolean
      }
      _measure_domains: { Args: { m: string }; Returns: string[] }
      _measure_value: {
        Args: { a: Json; p_field: string; p_parse: string }
        Returns: number
      }
      _norm_name: { Args: { p: string }; Returns: string }
      _notify: {
        Args: {
          p_body: string
          p_dedupe: string
          p_link: string
          p_title: string
          p_type: string
          p_user: string
        }
        Returns: undefined
      }
      _notify_care_team: {
        Args: {
          p_body: string
          p_dedupe_prefix: string
          p_link: string
          p_member: string
          p_title: string
          p_type: string
        }
        Returns: undefined
      }
      _notify_roles: {
        Args: {
          p_body: string
          p_dedupe_prefix: string
          p_link: string
          p_roles: Database["public"]["Enums"]["user_role"][]
          p_title: string
          p_type: string
        }
        Returns: undefined
      }
      _num_delta: { Args: { cur: string; prev: string }; Returns: string }
      _open_review_consults: {
        Args: { p_cycle: string; p_pkg: string }
        Returns: number
      }
      _open_round_after_doctor: { Args: { p_cycle: string }; Returns: number }
      _red_flags: { Args: { a: Json }; Returns: Json }
      _report_readers: {
        Args: { p_type: Database["public"]["Enums"]["report_type"] }
        Returns: Database["public"]["Enums"]["care_role"][]
      }
      _report_stub: {
        Args: { p_cycle: number; p_extra?: Json; p_title: string }
        Returns: Json
      }
      _role_in_cycle: {
        Args: {
          p_cycle: string
          p_role: Database["public"]["Enums"]["care_role"]
        }
        Returns: boolean
      }
      _role_started: {
        Args: {
          p_pkg: string
          p_role: Database["public"]["Enums"]["care_role"]
        }
        Returns: boolean
      }
      _save_safety: {
        Args: { p_fields: Json; p_member: string; p_source: string }
        Returns: undefined
      }
      _seed_cases_from_problem_list: {
        Args: {
          p_actor: string
          p_answers: Json
          p_member: string
          p_report: string
        }
        Returns: number
      }
      _start_program: {
        Args: { p_member: string; p_source: string; p_start: string }
        Returns: string
      }
      _thread_visible: {
        Args: {
          p_audience: Database["public"]["Enums"]["care_role"][]
          p_kind: string
          p_member: string
        }
        Returns: boolean
      }
      accept_invite: {
        Args: {
          p_full_name: string
          p_phone?: string
          p_token: string
          p_user_id: string
        }
        Returns: Json
      }
      activate_program: {
        Args: { p_member: string; p_start?: string }
        Returns: undefined
      }
      add_case_note: {
        Args: { p_case: string; p_summary: string }
        Returns: string
      }
      add_manual_doctor_review: {
        Args: { p_answers: Json; p_member: string; p_report_content: Json }
        Returns: string
      }
      admin_set_profile_email: {
        Args: { p_email: string; p_user: string }
        Returns: undefined
      }
      admin_update_profile: {
        Args: { p_patch: Json; p_user: string }
        Returns: undefined
      }
      amend_clinical_report: {
        Args: {
          p_answers: Json
          p_reason: string
          p_report: string
          p_report_content?: Json
        }
        Returns: string
      }
      amend_onboarding: {
        Args: {
          p_member: string
          p_patch: Json
          p_reason: string
          p_report_content?: Json
        }
        Returns: string
      }
      assign_care_team: {
        Args: {
          p_member: string
          p_role: Database["public"]["Enums"]["care_role"]
          p_user: string
        }
        Returns: string
      }
      auth_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      can_access_thread: { Args: { p_thread: string }; Returns: boolean }
      clear_safety_hold: {
        Args: { p_member: string; p_note: string }
        Returns: number
      }
      close_cycle_open_next: { Args: { p_cycle: string }; Returns: undefined }
      close_report: {
        Args: { p_cons: string; p_note?: string; p_reason: string }
        Returns: undefined
      }
      compile_performance_report: { Args: { p_cycle: string }; Returns: string }
      complete_renewal: {
        Args: { p_months?: number; p_renewal: string }
        Returns: string
      }
      create_checkin_link: {
        Args: { p_days?: number; p_member: string }
        Returns: string
      }
      create_member_with_invite: {
        Args: {
          p_address: string
          p_age: number
          p_caregiver_email: string
          p_city: string
          p_country: string
          p_duration_months?: number
          p_email: string
          p_emergency_contact_name: string
          p_emergency_contact_phone: string
          p_full_name: string
          p_gender: string
          p_language: string
          p_link_existing?: boolean
          p_occupation: string
          p_phone: string
          p_pin_code: string
          p_relationship_to_caregiver: string
          p_whatsapp: string
        }
        Returns: Json
      }
      deactivate_member: { Args: { p_member: string }; Returns: undefined }
      delete_member: {
        Args: { p_confirm_name: string; p_member: string }
        Returns: Json
      }
      emergency_card: { Args: { p_member: string }; Returns: Json }
      get_care_team: { Args: { p_member: string }; Returns: Json }
      get_checkin_link: { Args: { p_token: string }; Returns: Json }
      get_measure_series: {
        Args: { m: string; p_domain?: string }
        Returns: {
          at: string
          cycle_number: number
          domain: string
          higher_is_better: boolean
          label: string
          measure_key: string
          source: string
          unit: string
          value: number
        }[]
      }
      get_member_elderly_mode: { Args: { p_member: string }; Returns: boolean }
      get_onboarding_scoped: { Args: { m: string }; Returns: Json }
      get_report_view_receipts: {
        Args: { p_member: string }
        Returns: {
          last_viewed_at: string
          report_id: string
          viewer_name: string
        }[]
      }
      is_assigned_to: { Args: { m: string }; Returns: boolean }
      is_caregiver_of: { Args: { m: string }; Returns: boolean }
      is_member_self: { Args: { m: string }; Returns: boolean }
      list_diet_reviews: {
        Args: { p_member: string }
        Returns: {
          cycle_id: string
          file_name: string
          report_id: string
          review_date: string
          source: string
          uploaded_by: string
          uploader_name: string
        }[]
      }
      list_member_cycles: {
        Args: { p_member: string }
        Returns: {
          end_date: string
          id: string
          number: number
          start_date: string
          status: Database["public"]["Enums"]["cycle_status"]
        }[]
      }
      log_ai_generation: {
        Args: { p_kind: string; p_member: string; p_meta?: Json }
        Returns: undefined
      }
      log_report_view: { Args: { p_report: string }; Returns: undefined }
      mark_meeting_done: { Args: { p_cons: string }; Returns: undefined }
      mark_thread_read: { Args: { p_thread: string }; Returns: undefined }
      mark_video_watched: { Args: { p_member: string }; Returns: undefined }
      my_declining_measures: {
        Args: never
        Returns: {
          label: string
          latest: number
          measure_key: string
          member_id: string
          previous: number
        }[]
      }
      my_unread_threads: {
        Args: never
        Returns: {
          kind: string
          last_message_at: string
          member_id: string
          subject: string
          thread_id: string
          unread: number
        }[]
      }
      open_case: {
        Args: {
          p_detail?: string
          p_member: string
          p_severity?: string
          p_title: string
        }
        Returns: string
      }
      open_due_renewals: { Args: { p_today?: string }; Returns: Json }
      pause_program: { Args: { p_package: string }; Returns: undefined }
      post_message: {
        Args: { p_body: string; p_thread: string }
        Returns: string
      }
      propose_renewal: {
        Args: { p_member: string; p_months?: number; p_note?: string }
        Returns: string
      }
      reactivate_member: {
        Args: { p_duration_months: number; p_member: string }
        Returns: string
      }
      record_meeting_held: {
        Args: { p_cons: string; p_held_on: string }
        Returns: undefined
      }
      record_progress_report: {
        Args: {
          p_content: Json
          p_from: string
          p_member: string
          p_to: string
        }
        Returns: string
      }
      record_progress_summary: {
        Args: {
          p_content: Json
          p_cycle: string
          p_force?: boolean
          p_member: string
        }
        Returns: string
      }
      remove_uploaded_report: { Args: { p_report: string }; Returns: string[] }
      replace_caregiver_invite: {
        Args: { p_email: string; p_member: string }
        Returns: string
      }
      report_safety_event: {
        Args: {
          p_detail: string
          p_kind: string
          p_member: string
          p_reasons: string[]
        }
        Returns: string
      }
      request_safety_details: { Args: { p_member: string }; Returns: undefined }
      resolve_thread: {
        Args: { p_resolved?: boolean; p_thread: string }
        Returns: undefined
      }
      respond_to_renewal: {
        Args: { p_intent: string; p_note?: string; p_renewal: string }
        Returns: undefined
      }
      resume_program: { Args: { p_package: string }; Returns: undefined }
      revoke_checkin_link: { Args: { p_token: string }; Returns: undefined }
      revoke_invite: { Args: { p_invite: string }; Returns: Json }
      run_daily_jobs: { Args: { p_today?: string }; Returns: Json }
      save_member_safety: {
        Args: { p_fields: Json; p_member: string }
        Returns: undefined
      }
      set_account_status: {
        Args: {
          p_status: Database["public"]["Enums"]["account_status"]
          p_user_id: string
        }
        Returns: undefined
      }
      set_case_sharing: {
        Args: { p_case: string; p_shared: boolean }
        Returns: undefined
      }
      set_case_status: {
        Args: { p_case: string; p_note?: string; p_status: string }
        Returns: undefined
      }
      set_consultation_schedule: {
        Args: {
          p_at: string
          p_cons: string
          p_link?: string
          p_mode: Database["public"]["Enums"]["consult_mode"]
        }
        Returns: undefined
      }
      set_display_prefs: { Args: { p_prefs: Json }; Returns: undefined }
      set_member_elderly_mode: {
        Args: { p_enabled: boolean; p_member: string }
        Returns: undefined
      }
      set_member_photo: {
        Args: { p_member: string; p_path: string }
        Returns: undefined
      }
      set_package_duration: {
        Args: { p_months: number; p_package: string }
        Returns: undefined
      }
      set_report_sharing: {
        Args: { p_report: string; p_shared: boolean }
        Returns: undefined
      }
      start_thread: {
        Args: {
          p_audience?: Database["public"]["Enums"]["care_role"][]
          p_case?: string
          p_kind: string
          p_member: string
          p_subject: string
        }
        Returns: string
      }
      submit_checkin: {
        Args: { p_answers: Json; p_token: string }
        Returns: Json
      }
      submit_clinical_form: {
        Args: { p_answers: Json; p_cons: string; p_report_content?: Json }
        Returns: string
      }
      submit_feedback: { Args: { p_response: string }; Returns: undefined }
      submit_onboarding: {
        Args: { p_member: string; p_report_content?: Json; p_response: string }
        Returns: undefined
      }
      sync_my_email: { Args: never; Returns: undefined }
      transfer_caregiver: {
        Args: { p_member: string; p_new_user: string }
        Returns: undefined
      }
      update_member: {
        Args: { p_member: string; p_patch: Json }
        Returns: undefined
      }
      update_member_contacts: {
        Args: { p_member: string; p_patch: Json }
        Returns: undefined
      }
      update_my_profile: { Args: { p_patch: Json }; Returns: undefined }
      upload_diet_review: {
        Args: {
          p_cycle: string
          p_file_name: string
          p_member: string
          p_mime: string
          p_note?: string
          p_path: string
          p_review_date: string
          p_size: number
        }
        Returns: string
      }
      upload_report: {
        Args: {
          p_clearance?: string
          p_cons: string
          p_file_name: string
          p_mime: string
          p_note?: string
          p_path: string
          p_size: number
        }
        Returns: string
      }
    }
    Enums: {
      account_status: "active" | "suspended"
      care_role: "doctor" | "nutritionist" | "trainer" | "psychologist"
      consult_mode: "video" | "phone" | "in_person"
      cycle_status: "upcoming" | "active" | "closed"
      document_category:
        | "blood_work"
        | "imaging"
        | "prescription"
        | "discharge_summary"
        | "doctor_note"
        | "other"
      meeting_status: "to_schedule" | "scheduled" | "done" | "cancelled"
      member_status:
        | "invited"
        | "signed_up"
        | "onboarding"
        | "onboarded"
        | "assigned"
        | "initial_consults"
        | "ready_to_start"
        | "active"
        | "renewal_due"
        | "inactive"
      package_status: "not_started" | "active" | "paused" | "completed"
      report_type:
        | "onboarding_summary"
        | "doctor_initial"
        | "doctor_review"
        | "nutrition_plan"
        | "nutrition_review"
        | "training_plan"
        | "training_review"
        | "wellbeing"
        | "performance"
        | "progress_summary"
      submit_status: "pending" | "submitted" | "closed"
      user_role:
        | "admin"
        | "coordinator"
        | "doctor"
        | "nutritionist"
        | "trainer"
        | "psychologist"
        | "caregiver"
        | "member"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_status: ["active", "suspended"],
      care_role: ["doctor", "nutritionist", "trainer", "psychologist"],
      consult_mode: ["video", "phone", "in_person"],
      cycle_status: ["upcoming", "active", "closed"],
      document_category: [
        "blood_work",
        "imaging",
        "prescription",
        "discharge_summary",
        "doctor_note",
        "other",
      ],
      meeting_status: ["to_schedule", "scheduled", "done", "cancelled"],
      member_status: [
        "invited",
        "signed_up",
        "onboarding",
        "onboarded",
        "assigned",
        "initial_consults",
        "ready_to_start",
        "active",
        "renewal_due",
        "inactive",
      ],
      package_status: ["not_started", "active", "paused", "completed"],
      report_type: [
        "onboarding_summary",
        "doctor_initial",
        "doctor_review",
        "nutrition_plan",
        "nutrition_review",
        "training_plan",
        "training_review",
        "wellbeing",
        "performance",
        "progress_summary",
      ],
      submit_status: ["pending", "submitted", "closed"],
      user_role: [
        "admin",
        "coordinator",
        "doctor",
        "nutritionist",
        "trainer",
        "psychologist",
        "caregiver",
        "member",
      ],
    },
  },
} as const
