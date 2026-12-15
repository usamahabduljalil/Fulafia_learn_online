export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      assignment_submissions: {
        Row: {
          assignment_id: string
          feedback: string | null
          file_url: string | null
          grade: number | null
          graded_at: string | null
          id: string
          storage_path: string | null
          student_id: string
          submission_text: string | null
          submitted_at: string
        }
        Insert: {
          assignment_id: string
          feedback?: string | null
          file_url?: string | null
          grade?: number | null
          graded_at?: string | null
          id?: string
          storage_path?: string | null
          student_id: string
          submission_text?: string | null
          submitted_at?: string
        }
        Update: {
          assignment_id?: string
          feedback?: string | null
          file_url?: string | null
          grade?: number | null
          graded_at?: string | null
          id?: string
          storage_path?: string | null
          student_id?: string
          submission_text?: string | null
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_submissions_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          allow_late_submissions: boolean
          allow_resubmission: boolean
          class_id: string
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          id: string
          points: number | null
          title: string
          updated_at: string
        }
        Insert: {
          allow_late_submissions?: boolean
          allow_resubmission?: boolean
          class_id: string
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          id?: string
          points?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          allow_late_submissions?: boolean
          allow_resubmission?: boolean
          class_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          id?: string
          points?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      class_enrollments: {
        Row: {
          class_id: string
          enrolled_at: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
        }
        Insert: {
          class_id: string
          enrolled_at?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
        }
        Update: {
          class_id?: string
          enrolled_at?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_enrollments_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_enrollments_reviewed_by_fkey"
            columns: ["reviewed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_enrollments_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      class_invites: {
        Row: {
          class_id: string
          code_hash: string
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          max_uses: number | null
          use_count: number
        }
        Insert: {
          class_id: string
          code_hash: string
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          use_count?: number
        }
        Update: {
          class_id?: string
          code_hash?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          use_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "class_invites_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_invites_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      class_resources: {
        Row: {
          class_id: string
          created_at: string
          description: string | null
          file_url: string | null
          id: string
          resource_type: string
          storage_path: string | null
          title: string
          updated_at: string
          uploaded_by: string
        }
        Insert: {
          class_id: string
          created_at?: string
          description?: string | null
          file_url?: string | null
          id?: string
          resource_type?: string
          storage_path?: string | null
          title: string
          updated_at?: string
          uploaded_by: string
        }
        Update: {
          class_id?: string
          created_at?: string
          description?: string | null
          file_url?: string | null
          id?: string
          resource_type?: string
          storage_path?: string | null
          title?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_resources_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_resources_uploaded_by_fkey"
            columns: ["uploaded_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      class_sessions: {
        Row: {
          class_id: string
          created_at: string
          duration_minutes: number
          ended_at: string | null
          engagement_mode: Database["public"]["Enums"]["engagement_mode"]
          feedback_condition: string
          id: string
          livekit_room_name: string
          meeting_url: string | null
          research_enabled: boolean
          research_group: string | null
          scheduled_at: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          title: string
          updated_at: string
        }
        Insert: {
          class_id: string
          created_at?: string
          duration_minutes?: number
          ended_at?: string | null
          engagement_mode?: Database["public"]["Enums"]["engagement_mode"]
          feedback_condition?: string
          id?: string
          livekit_room_name?: string
          meeting_url?: string | null
          research_enabled?: boolean
          research_group?: string | null
          scheduled_at: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["session_status"]
          title: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          duration_minutes?: number
          ended_at?: string | null
          engagement_mode?: Database["public"]["Enums"]["engagement_mode"]
          feedback_condition?: string
          id?: string
          livekit_room_name?: string
          meeting_url?: string | null
          research_enabled?: boolean
          research_group?: string | null
          scheduled_at?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["session_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          access_mode: Database["public"]["Enums"]["class_access_mode"]
          archived_at: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          teacher_id: string
          updated_at: string
        }
        Insert: {
          access_mode?: Database["public"]["Enums"]["class_access_mode"]
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          teacher_id: string
          updated_at?: string
        }
        Update: {
          access_mode?: Database["public"]["Enums"]["class_access_mode"]
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_teacher_id_fkey"
            columns: ["teacher_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_metrics: {
        Row: {
          app_version: string | null
          attention_score: number | null
          camera_enabled: boolean | null
          face_present: boolean | null
          feedback_condition: string | null
          hypothetical_alert: boolean | null
          hypothetical_nudge: boolean | null
          id: string
          interval_seconds: number
          nudge_triggered: boolean
          overall_engagement_score: number | null
          recorded_at: string
          sample_coverage: Json | null
          screen_focus_score: number | null
          session_id: string
          signal_availability: Json | null
          signal_confidence: number | null
          speaking_seconds: number
          speaking_turns: number
          student_id: string
          voice_activity_score: number | null
          window_ended_at: string | null
          window_id: string | null
          window_started_at: string | null
          word_count: number
        }
        Insert: {
          app_version?: string | null
          attention_score?: number | null
          camera_enabled?: boolean | null
          face_present?: boolean | null
          feedback_condition?: string | null
          hypothetical_alert?: boolean | null
          hypothetical_nudge?: boolean | null
          id?: string
          interval_seconds?: number
          nudge_triggered?: boolean
          overall_engagement_score?: number | null
          recorded_at?: string
          sample_coverage?: Json | null
          screen_focus_score?: number | null
          session_id: string
          signal_availability?: Json | null
          signal_confidence?: number | null
          speaking_seconds?: number
          speaking_turns?: number
          student_id: string
          voice_activity_score?: number | null
          window_ended_at?: string | null
          window_id?: string | null
          window_started_at?: string | null
          word_count?: number
        }
        Update: {
          app_version?: string | null
          attention_score?: number | null
          camera_enabled?: boolean | null
          face_present?: boolean | null
          feedback_condition?: string | null
          hypothetical_alert?: boolean | null
          hypothetical_nudge?: boolean | null
          id?: string
          interval_seconds?: number
          nudge_triggered?: boolean
          overall_engagement_score?: number | null
          recorded_at?: string
          sample_coverage?: Json | null
          screen_focus_score?: number | null
          session_id?: string
          signal_availability?: Json | null
          signal_confidence?: number | null
          speaking_seconds?: number
          speaking_turns?: number
          student_id?: string
          voice_activity_score?: number | null
          window_ended_at?: string | null
          window_id?: string | null
          window_started_at?: string | null
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "engagement_metrics_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_metrics_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_events: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          event_type: string
          id: string
          reason: string
          score: number | null
          session_id: string
          student_id: string
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          event_type: string
          id?: string
          reason: string
          score?: number | null
          session_id: string
          student_id: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          event_type?: string
          id?: string
          reason?: string
          score?: number | null
          session_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_events_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_events_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_events_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      research_participants: {
        Row: {
          class_id: string
          participant_code: string
          student_id: string
        }
        Insert: {
          class_id: string
          participant_code?: string
          student_id: string
        }
        Update: {
          class_id?: string
          participant_code?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_participants_class_id_fkey"
            columns: ["class_id"]
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_participants_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      session_access_overrides: {
        Row: {
          created_at: string
          expires_at: string
          granted_by: string
          id: string
          reason: string
          session_id: string
          student_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          granted_by: string
          id?: string
          reason: string
          session_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          granted_by?: string
          id?: string
          reason?: string
          session_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_access_overrides_granted_by_fkey"
            columns: ["granted_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_access_overrides_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_access_overrides_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      session_attendance: {
        Row: {
          connection_id: string | null
          duration_minutes: number | null
          duration_seconds: number | null
          id: string
          joined_at: string
          left_at: string | null
          session_id: string
          student_id: string
          verification_method: string
        }
        Insert: {
          connection_id?: string | null
          duration_minutes?: number | null
          duration_seconds?: number | null
          id?: string
          joined_at?: string
          left_at?: string | null
          session_id: string
          student_id: string
          verification_method?: string
        }
        Update: {
          connection_id?: string | null
          duration_minutes?: number | null
          duration_seconds?: number | null
          id?: string
          joined_at?: string
          left_at?: string | null
          session_id?: string
          student_id?: string
          verification_method?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_attendance_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_biometric_verifications: {
        Row: {
          expires_at: string
          session_id: string
          student_id: string
          verified_at: string
        }
        Insert: {
          expires_at: string
          session_id: string
          student_id: string
          verified_at?: string
        }
        Update: {
          expires_at?: string
          session_id?: string
          student_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_biometric_verifications_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_biometric_verifications_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      session_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_messages_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      student_biometrics: {
        Row: {
          consented_at: string
          encrypted_descriptor: string
          encryption_iv: string
          enrolled_at: string
          model_version: string
          updated_at: string
          user_id: string
        }
        Insert: {
          consented_at: string
          encrypted_descriptor: string
          encryption_iv: string
          enrolled_at?: string
          model_version: string
          updated_at?: string
          user_id: string
        }
        Update: {
          consented_at?: string
          encrypted_descriptor?: string
          encryption_iv?: string
          enrolled_at?: string
          model_version?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_biometrics_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_session_reports: {
        Row: {
          alerts_count: number
          attendance_seconds: number
          average_attention: number | null
          average_overall: number | null
          average_screen_focus: number | null
          average_voice_activity: number | null
          generated_at: string
          id: string
          measurement_coverage: Json | null
          nudges_count: number
          overrides_count: number
          session_id: string
          speaking_seconds: number
          speaking_turns: number
          student_id: string
          timeline: Json
          word_count: number
        }
        Insert: {
          alerts_count?: number
          attendance_seconds?: number
          average_attention?: number | null
          average_overall?: number | null
          average_screen_focus?: number | null
          average_voice_activity?: number | null
          generated_at?: string
          id?: string
          measurement_coverage?: Json | null
          nudges_count?: number
          overrides_count?: number
          session_id: string
          speaking_seconds?: number
          speaking_turns?: number
          student_id: string
          timeline?: Json
          word_count?: number
        }
        Update: {
          alerts_count?: number
          attendance_seconds?: number
          average_attention?: number | null
          average_overall?: number | null
          average_screen_focus?: number | null
          average_voice_activity?: number | null
          generated_at?: string
          id?: string
          measurement_coverage?: Json | null
          nudges_count?: number
          overrides_count?: number
          session_id?: string
          speaking_seconds?: number
          speaking_turns?: number
          student_id?: string
          timeline?: Json
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_session_reports_session_id_fkey"
            columns: ["session_id"]
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_session_reports_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_invites: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_invites_used_by_fkey"
            columns: ["used_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      pg_all_foreign_keys: {
        Row: {
          fk_columns: unknown[] | null
          fk_constraint_name: unknown
          fk_schema_name: unknown
          fk_table_name: unknown
          fk_table_oid: unknown
          is_deferrable: boolean | null
          is_deferred: boolean | null
          match_type: string | null
          on_delete: string | null
          on_update: string | null
          pk_columns: unknown[] | null
          pk_constraint_name: unknown
          pk_index_name: unknown
          pk_schema_name: unknown
          pk_table_name: unknown
          pk_table_oid: unknown
        }
        Relationships: []
      }
      tap_funky: {
        Row: {
          args: string | null
          is_definer: boolean | null
          is_strict: boolean | null
          is_visible: boolean | null
          kind: unknown
          langoid: unknown
          name: unknown
          oid: unknown
          owner: unknown
          returns: string | null
          returns_set: boolean | null
          schema: unknown
          volatility: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _cleanup: { Args: never; Returns: boolean }
      _contract_on: { Args: { "": string }; Returns: unknown }
      _currtest: { Args: never; Returns: number }
      _db_privs: { Args: never; Returns: unknown[] }
      _extensions: { Args: never; Returns: unknown[] }
      _get: { Args: { "": string }; Returns: number }
      _get_latest: { Args: { "": string }; Returns: number[] }
      _get_note: { Args: { "": string }; Returns: string }
      _is_verbose: { Args: never; Returns: boolean }
      _prokind: { Args: { p_oid: unknown }; Returns: unknown }
      _query: { Args: { "": string }; Returns: string }
      _refine_vol: { Args: { "": string }; Returns: string }
      _retval: { Args: { "": string }; Returns: string }
      _table_privs: { Args: never; Returns: unknown[] }
      _temptypes: { Args: { "": string }; Returns: string }
      _todo: { Args: never; Returns: string }
      can_access_session: {
        Args: { _session_id: string; _user_id?: string }
        Returns: boolean
      }
      col_is_null:
        | {
            Args: {
              column_name: unknown
              description?: string
              schema_name: unknown
              table_name: unknown
            }
            Returns: string
          }
        | {
            Args: {
              column_name: unknown
              description?: string
              table_name: unknown
            }
            Returns: string
          }
      col_not_null:
        | {
            Args: {
              column_name: unknown
              description?: string
              schema_name: unknown
              table_name: unknown
            }
            Returns: string
          }
        | {
            Args: {
              column_name: unknown
              description?: string
              table_name: unknown
            }
            Returns: string
          }
      complete_session_report: {
        Args: { _end_session?: boolean; _session_id: string }
        Returns: number
      }
      create_class_invite: {
        Args: {
          _class_id: string
          _code: string
          _expires_at?: string
          _max_uses?: number
        }
        Returns: string
      }
      diag:
        | {
            Args: { msg: unknown }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.diag(msg => text), public.diag(msg => anyelement). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
        | {
            Args: { msg: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.diag(msg => text), public.diag(msg => anyelement). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
      diag_test_name: { Args: { "": string }; Returns: string }
      do_tap:
        | { Args: never; Returns: string[] }
        | { Args: { "": string }; Returns: string[] }
      export_research_session: { Args: { _session_id: string }; Returns: Json }
      fail:
        | { Args: never; Returns: string }
        | { Args: { "": string }; Returns: string }
      finalize_session_reports: {
        Args: { _session_id: string }
        Returns: number
      }
      findfuncs: { Args: { "": string }; Returns: string[] }
      finish: { Args: { exception_on_failure?: boolean }; Returns: string[] }
      format_type_string: { Args: { "": string }; Returns: string }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_unique: { Args: { "": string }; Returns: string }
      in_todo: { Args: never; Returns: boolean }
      is_active_class_member: {
        Args: { _class_id: string; _user_id?: string }
        Returns: boolean
      }
      is_class_teacher: {
        Args: { _class_id: string; _user_id?: string }
        Returns: boolean
      }
      is_empty: { Args: { "": string }; Returns: string }
      isnt_empty: { Args: { "": string }; Returns: string }
      lives_ok: { Args: { "": string }; Returns: string }
      no_plan: { Args: never; Returns: boolean[] }
      num_failed: { Args: never; Returns: number }
      os_name: { Args: never; Returns: string }
      pass:
        | { Args: never; Returns: string }
        | { Args: { "": string }; Returns: string }
      pg_version: { Args: never; Returns: string }
      pg_version_num: { Args: never; Returns: number }
      pgtap_version: { Args: never; Returns: number }
      purge_expired_engagement_metrics: { Args: never; Returns: number }
      record_engagement_window: { Args: { _payload: Json }; Returns: Json }
      redeem_teacher_invite: {
        Args: { _code: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      request_class_enrollment: {
        Args: { _class_id: string; _invite_code?: string }
        Returns: Database["public"]["Enums"]["enrollment_status"]
      }
      runtests:
        | { Args: never; Returns: string[] }
        | { Args: { "": string }; Returns: string[] }
      skip:
        | { Args: { "": string }; Returns: string }
        | { Args: { how_many: number; why: string }; Returns: string }
      throws_ok: { Args: { "": string }; Returns: string }
      todo:
        | { Args: { how_many: number }; Returns: boolean[] }
        | { Args: { how_many: number; why: string }; Returns: boolean[] }
        | { Args: { why: string }; Returns: boolean[] }
        | { Args: { how_many: number; why: string }; Returns: boolean[] }
      todo_end: { Args: never; Returns: boolean[] }
      todo_start:
        | { Args: never; Returns: boolean[] }
        | { Args: { "": string }; Returns: boolean[] }
    }
    Enums: {
      app_role: "teacher" | "student"
      class_access_mode: "public" | "invite" | "approval"
      engagement_mode: "lecture" | "interactive"
      enrollment_status: "pending" | "active" | "rejected"
      session_status: "scheduled" | "active" | "completed" | "cancelled"
      user_role: "teacher" | "student"
    }
    CompositeTypes: {
      _time_trial_type: {
        a_time: number | null
      }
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
      app_role: ["teacher", "student"],
      class_access_mode: ["public", "invite", "approval"],
      engagement_mode: ["lecture", "interactive"],
      enrollment_status: ["pending", "active", "rejected"],
      session_status: ["scheduled", "active", "completed", "cancelled"],
      user_role: ["teacher", "student"],
    },
  },
} as const
