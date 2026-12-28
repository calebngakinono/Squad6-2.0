
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "account_suspensions": {
                  Row: {
                    "reason": string | null,"suspended_at": string,"suspended_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "reason"?: string | null,"suspended_at"?: string,"suspended_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "reason"?: string | null,"suspended_at"?: string,"suspended_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "account_suspensions_suspended_by_fkey"
      columns: ["suspended_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "account_suspensions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"achievement_definitions": {
                  Row: {
                    "active": boolean,"artwork": string,"criteria": NonNullable<Json>,"criteria_version": number,"description": string,"exclusive": boolean,"key": string,"kind": string,"name": string,"sort": number,"subject": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"artwork": string,"criteria"?: NonNullable<Json>,"criteria_version"?: number,"description": string,"exclusive"?: boolean,"key": string,"kind": string,"name": string,"sort"?: number,"subject": string
                  }
                  Update: {
                    "active"?: boolean,"artwork"?: string,"criteria"?: NonNullable<Json>,"criteria_version"?: number,"description"?: string,"exclusive"?: boolean,"key"?: string,"kind"?: string,"name"?: string,"sort"?: number,"subject"?: string
                  }
                  Relationships: [
                    
                  ]
                },"athlete_achievements": {
                  Row: {
                    "award_key": string,"city_id": number | null,"country_code": string | null,"created_at": string,"criteria_version": number,"definition_key": string,"earned_at": string,"id": string,"period_id": string | null,"revoked_at": string | null,"revoked_reason": string | null,"scope": string | null,"source": NonNullable<Json>,"stats": NonNullable<Json>,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "award_key": string,"city_id"?: number | null,"country_code"?: string | null,"created_at"?: string,"criteria_version": number,"definition_key": string,"earned_at": string,"id"?: string,"period_id"?: string | null,"revoked_at"?: string | null,"revoked_reason"?: string | null,"scope"?: string | null,"source"?: NonNullable<Json>,"stats"?: NonNullable<Json>,"user_id": string
                  }
                  Update: {
                    "award_key"?: string,"city_id"?: number | null,"country_code"?: string | null,"created_at"?: string,"criteria_version"?: number,"definition_key"?: string,"earned_at"?: string,"id"?: string,"period_id"?: string | null,"revoked_at"?: string | null,"revoked_reason"?: string | null,"scope"?: string | null,"source"?: NonNullable<Json>,"stats"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "athlete_achievements_definition_key_fkey"
      columns: ["definition_key"]
isOneToOne: false
      referencedRelation: "achievement_definitions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "athlete_achievements_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"athlete_home_cities": {
                  Row: {
                    "city_id": number,"from_date": string,"from_season": number,"set_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city_id": number,"from_date": string,"from_season": number,"set_at"?: string,"user_id": string
                  }
                  Update: {
                    "city_id"?: number,"from_date"?: string,"from_season"?: number,"set_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "athlete_home_cities_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                },"blocked_terms": {
                  Row: {
                    "added_at": string,"term": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"term": string
                  }
                  Update: {
                    "added_at"?: string,"term"?: string
                  }
                  Relationships: [
                    
                  ]
                },"challenge_awards": {
                  Row: {
                    "id": string,"participant_id": string,"reached_at": string,"rule_version": string,"tier": string,"tier_points": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"participant_id": string,"reached_at"?: string,"rule_version": string,"tier": string,"tier_points": number
                  }
                  Update: {
                    "id"?: string,"participant_id"?: string,"reached_at"?: string,"rule_version"?: string,"tier"?: string,"tier_points"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_awards_participant_id_fkey"
      columns: ["participant_id"]
isOneToOne: false
      referencedRelation: "challenge_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_awards_rule_version_fkey"
      columns: ["rule_version"]
isOneToOne: false
      referencedRelation: "scoring_rule_versions"
      referencedColumns: ["version"]
    }
                  ]
                },"challenge_participants": {
                  Row: {
                    "accepted_workouts": number,"challenge_id": string,"distance_m": NonNullable<Json>,"evaluated_at": string | null,"home_timezone": string,"id": string,"joined_at": string,"squad_id": string | null,"tier": string | null,"user_id": string,"week_ends_at": string,"week_start": string,"week_starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_workouts"?: number,"challenge_id": string,"distance_m"?: NonNullable<Json>,"evaluated_at"?: string | null,"home_timezone": string,"id"?: string,"joined_at": string,"squad_id"?: string | null,"tier"?: string | null,"user_id": string,"week_ends_at": string,"week_start": string,"week_starts_at": string
                  }
                  Update: {
                    "accepted_workouts"?: number,"challenge_id"?: string,"distance_m"?: NonNullable<Json>,"evaluated_at"?: string | null,"home_timezone"?: string,"id"?: string,"joined_at"?: string,"squad_id"?: string | null,"tier"?: string | null,"user_id"?: string,"week_ends_at"?: string,"week_start"?: string,"week_starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_participants_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_participants_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_participants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenges": {
                  Row: {
                    "available_from": string,"available_until": string | null,"config": NonNullable<Json>,"created_at": string,"description": string,"id": string,"kind": string,"sort_order": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "available_from": string,"available_until"?: string | null,"config": NonNullable<Json>,"created_at"?: string,"description": string,"id": string,"kind": string,"sort_order"?: number,"title": string
                  }
                  Update: {
                    "available_from"?: string,"available_until"?: string | null,"config"?: NonNullable<Json>,"created_at"?: string,"description"?: string,"id"?: string,"kind"?: string,"sort_order"?: number,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cities": {
                  Row: {
                    "country": string,"country_code": string,"id": number,"name": string,"population": number,"region": string | null,"search_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country": string,"country_code": string,"id": number,"name": string,"population": number,"region"?: string | null,"search_name": string
                  }
                  Update: {
                    "country"?: string,"country_code"?: string,"id"?: number,"name"?: string,"population"?: number,"region"?: string | null,"search_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"competition_periods": {
                  Row: {
                    "created_at": string,"ends_on": string,"finalized_at": string | null,"id": string,"kind": string,"ranked": boolean,"season_type": string | null,"starts_on": string,"titles": boolean,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ends_on": string,"finalized_at"?: string | null,"id": string,"kind": string,"ranked"?: boolean,"season_type"?: string | null,"starts_on": string,"titles"?: boolean,"year": number
                  }
                  Update: {
                    "created_at"?: string,"ends_on"?: string,"finalized_at"?: string | null,"id"?: string,"kind"?: string,"ranked"?: boolean,"season_type"?: string | null,"starts_on"?: string,"titles"?: boolean,"year"?: number
                  }
                  Relationships: [
                    
                  ]
                },"competition_settings": {
                  Row: {
                    "id": boolean,"points_paused": boolean,"ranked_from": string | null,"second_tier_enabled": boolean,"sponsored_enabled": boolean,"titles_from": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: boolean,"points_paused"?: boolean,"ranked_from"?: string | null,"second_tier_enabled"?: boolean,"sponsored_enabled"?: boolean,"titles_from"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "id"?: boolean,"points_paused"?: boolean,"ranked_from"?: string | null,"second_tier_enabled"?: boolean,"sponsored_enabled"?: boolean,"titles_from"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"competition_settings_log": {
                  Row: {
                    "changed_by": string,"created_at": string,"id": number,"name": string,"new_value": string | null,"old_value": string | null,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by": string,"created_at"?: string,"id"?: never,"name": string,"new_value"?: string | null,"old_value"?: string | null,"reason": string
                  }
                  Update: {
                    "changed_by"?: string,"created_at"?: string,"id"?: never,"name"?: string,"new_value"?: string | null,"old_value"?: string | null,"reason"?: string
                  }
                  Relationships: [
                    
                  ]
                },"deployment_environment": {
                  Row: {
                    "name": string,"set_at": string,"singleton": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "name": string,"set_at"?: string,"singleton"?: boolean
                  }
                  Update: {
                    "name"?: string,"set_at"?: string,"singleton"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"dm_messages": {
                  Row: {
                    "body": string | null,"created_at": string,"deleted_at": string | null,"id": string,"sender_id": string,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"sender_id": string,"thread_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"sender_id"?: string,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dm_messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dm_messages_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "dm_threads"
      referencedColumns: ["id"]
    }
                  ]
                },"dm_reads": {
                  Row: {
                    "last_read_at": string,"thread_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_read_at"?: string,"thread_id": string,"user_id": string
                  }
                  Update: {
                    "last_read_at"?: string,"thread_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dm_reads_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "dm_threads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dm_reads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dm_reports": {
                  Row: {
                    "created_at": string,"id": string,"message_id": string,"reason": string | null,"reporter_id": string,"resolved_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"message_id": string,"reason"?: string | null,"reporter_id": string,"resolved_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"message_id"?: string,"reason"?: string | null,"reporter_id"?: string,"resolved_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dm_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "dm_messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dm_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "dm_reports_awaiting_review"
      referencedColumns: ["message_id"]
    },{
      foreignKeyName: "dm_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dm_threads": {
                  Row: {
                    "created_at": string,"id": string,"last_message_at": string | null,"user_a": string,"user_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_message_at"?: string | null,"user_a": string,"user_b": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_message_at"?: string | null,"user_a"?: string,"user_b"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dm_threads_user_a_fkey"
      columns: ["user_a"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dm_threads_user_b_fkey"
      columns: ["user_b"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"entitlements": {
                  Row: {
                    "active": boolean,"entitlement": string,"environment": string,"expires_at": string | null,"last_event_at": string,"product_id": string | null,"store": string | null,"updated_at": string,"user_id": string,"will_renew": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"entitlement": string,"environment"?: string,"expires_at"?: string | null,"last_event_at": string,"product_id"?: string | null,"store"?: string | null,"updated_at"?: string,"user_id": string,"will_renew"?: boolean
                  }
                  Update: {
                    "active"?: boolean,"entitlement"?: string,"environment"?: string,"expires_at"?: string | null,"last_event_at"?: string,"product_id"?: string | null,"store"?: string | null,"updated_at"?: string,"user_id"?: string,"will_renew"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"foods": {
                  Row: {
                    "carbs_100g": number,"category": string | null,"fat_100g": number,"fiber_100g": number | null,"id": number,"kcal_100g": number,"name": string,"portions": NonNullable<Json>,"protein_100g": number,"source": string,"source_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_100g": number,"category"?: string | null,"fat_100g": number,"fiber_100g"?: number | null,"id"?: never,"kcal_100g": number,"name": string,"portions"?: NonNullable<Json>,"protein_100g": number,"source": string,"source_id": string
                  }
                  Update: {
                    "carbs_100g"?: number,"category"?: string | null,"fat_100g"?: number,"fiber_100g"?: number | null,"id"?: never,"kcal_100g"?: number,"name"?: string,"portions"?: NonNullable<Json>,"protein_100g"?: number,"source"?: string,"source_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"meal_items": {
                  Row: {
                    "amount": string | null,"carbs_g": number,"confidence": string | null,"estimated": boolean,"fat_g": number,"grams": number | null,"id": string,"kcal": number,"meal_id": string,"name": string,"position": number,"protein_g": number,"source": string,"source_ref": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: string | null,"carbs_g": number,"confidence"?: string | null,"estimated": boolean,"fat_g": number,"grams"?: number | null,"id"?: string,"kcal": number,"meal_id": string,"name": string,"position": number,"protein_g": number,"source": string,"source_ref"?: string | null,"user_id": string
                  }
                  Update: {
                    "amount"?: string | null,"carbs_g"?: number,"confidence"?: string | null,"estimated"?: boolean,"fat_g"?: number,"grams"?: number | null,"id"?: string,"kcal"?: number,"meal_id"?: string,"name"?: string,"position"?: number,"protein_g"?: number,"source"?: string,"source_ref"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_items_meal_id_fkey"
      columns: ["meal_id"]
isOneToOne: false
      referencedRelation: "meals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"meals": {
                  Row: {
                    "carbs_g": number,"client_meal_id": string,"created_at": string,"deleted_at": string | null,"eaten_at": string,"estimated": boolean,"fat_g": number,"id": string,"kcal": number,"local_date": string,"method": string,"note": string | null,"photo_path": string | null,"protein_g": number,"slot": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_g"?: number,"client_meal_id": string,"created_at"?: string,"deleted_at"?: string | null,"eaten_at": string,"estimated"?: boolean,"fat_g"?: number,"id"?: string,"kcal"?: number,"local_date": string,"method": string,"note"?: string | null,"photo_path"?: string | null,"protein_g"?: number,"slot": string,"title": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "carbs_g"?: number,"client_meal_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"eaten_at"?: string,"estimated"?: boolean,"fat_g"?: number,"id"?: string,"kcal"?: number,"local_date"?: string,"method"?: string,"note"?: string | null,"photo_path"?: string | null,"protein_g"?: number,"slot"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_actions": {
                  Row: {
                    "action": string,"created_at": string,"id": string,"moderator_id": string | null,"note": string | null,"snapshot": Json | null,"target_id": string,"target_kind": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id"?: string,"moderator_id"?: string | null,"note"?: string | null,"snapshot"?: Json | null,"target_id": string,"target_kind": string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: string,"moderator_id"?: string | null,"note"?: string | null,"snapshot"?: Json | null,"target_id"?: string,"target_kind"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_actions_moderator_id_fkey"
      columns: ["moderator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderators": {
                  Row: {
                    "added_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"user_id": string
                  }
                  Update: {
                    "added_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderators_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_outbox": {
                  Row: {
                    "attempts": number,"body": string,"created_at": string,"dedupe_key": string,"error": string | null,"id": string,"kind": string,"request_id": number | null,"send_after": string,"sent_at": string | null,"title": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"body": string,"created_at"?: string,"dedupe_key": string,"error"?: string | null,"id"?: string,"kind": string,"request_id"?: number | null,"send_after"?: string,"sent_at"?: string | null,"title": string,"url": string,"user_id": string
                  }
                  Update: {
                    "attempts"?: number,"body"?: string,"created_at"?: string,"dedupe_key"?: string,"error"?: string | null,"id"?: string,"kind"?: string,"request_id"?: number | null,"send_after"?: string,"sent_at"?: string | null,"title"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_outbox_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_preferences": {
                  Row: {
                    "auto_import": boolean,"awards": boolean,"challenges": boolean,"commitments": boolean,"direct_messages": boolean,"goal_progress": boolean,"join_requests": boolean,"moderation": boolean,"quiet_end": string,"quiet_start": string,"reminders": boolean,"scoring": boolean,"squad_activity": boolean,"squad_messages": boolean,"updated_at": string,"user_id": string,"workout_detection": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_import"?: boolean,"awards"?: boolean,"challenges"?: boolean,"commitments"?: boolean,"direct_messages"?: boolean,"goal_progress"?: boolean,"join_requests"?: boolean,"moderation"?: boolean,"quiet_end"?: string,"quiet_start"?: string,"reminders"?: boolean,"scoring"?: boolean,"squad_activity"?: boolean,"squad_messages"?: boolean,"updated_at"?: string,"user_id": string,"workout_detection"?: boolean
                  }
                  Update: {
                    "auto_import"?: boolean,"awards"?: boolean,"challenges"?: boolean,"commitments"?: boolean,"direct_messages"?: boolean,"goal_progress"?: boolean,"join_requests"?: boolean,"moderation"?: boolean,"quiet_end"?: string,"quiet_start"?: string,"reminders"?: boolean,"scoring"?: boolean,"squad_activity"?: boolean,"squad_messages"?: boolean,"updated_at"?: string,"user_id"?: string,"workout_detection"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"nutrition_goals": {
                  Row: {
                    "activity": string | null,"birth_year": number | null,"calories": number,"carbs_g": number,"fat_g": number,"goal": string,"height_cm": number | null,"method": string,"protein_g": number,"sex": string | null,"updated_at": string,"user_id": string,"water_ml": number | null,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity"?: string | null,"birth_year"?: number | null,"calories": number,"carbs_g": number,"fat_g": number,"goal": string,"height_cm"?: number | null,"method": string,"protein_g": number,"sex"?: string | null,"updated_at"?: string,"user_id": string,"water_ml"?: number | null,"weight_kg"?: number | null
                  }
                  Update: {
                    "activity"?: string | null,"birth_year"?: number | null,"calories"?: number,"carbs_g"?: number,"fat_g"?: number,"goal"?: string,"height_cm"?: number | null,"method"?: string,"protein_g"?: number,"sex"?: string | null,"updated_at"?: string,"user_id"?: string,"water_ml"?: number | null,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "nutrition_goals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"nutrition_scans": {
                  Row: {
                    "created_at": string,"id": number,"kind": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"kind": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"kind"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "nutrition_scans_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"nutrition_settings": {
                  Row: {
                    "accept_sandbox": boolean,"free_daily_scans": number,"id": boolean,"member_daily_scans": number,"price_label": string | null,"subscriptions_live": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accept_sandbox"?: boolean,"free_daily_scans"?: number,"id"?: boolean,"member_daily_scans"?: number,"price_label"?: string | null,"subscriptions_live"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "accept_sandbox"?: boolean,"free_daily_scans"?: number,"id"?: boolean,"member_daily_scans"?: number,"price_label"?: string | null,"subscriptions_live"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"onboarding_flows": {
                  Row: {
                    "active": boolean,"created_at": string,"definition": NonNullable<Json>,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"definition": NonNullable<Json>,"version": number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"definition"?: NonNullable<Json>,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"platform_activity_types": {
                  Row: {
                    "code": string,"name": string,"provider": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"name": string,"provider": string
                  }
                  Update: {
                    "code"?: string,"name"?: string,"provider"?: string
                  }
                  Relationships: [
                    
                  ]
                },"points_corrections": {
                  Row: {
                    "after_points": number,"approved_by": string,"before_points": number,"created_at": string,"id": number,"ledger_id": number,"reason": string,"requested_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "after_points": number,"approved_by": string,"before_points": number,"created_at"?: string,"id"?: never,"ledger_id": number,"reason": string,"requested_by": string
                  }
                  Update: {
                    "after_points"?: number,"approved_by"?: string,"before_points"?: number,"created_at"?: string,"id"?: never,"ledger_id"?: number,"reason"?: string,"requested_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "points_corrections_ledger_id_fkey"
      columns: ["ledger_id"]
isOneToOne: true
      referencedRelation: "points_ledger"
      referencedColumns: ["id"]
    }
                  ]
                },"points_ledger": {
                  Row: {
                    "created_at": string,"id": number,"kind": string,"local_date": string,"month_id": string | null,"points": number,"reason": string,"revision": number,"rule_version": string,"season": number,"season_id": string | null,"source_id": string,"source_type": string,"squad_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"kind": string,"local_date": string,"month_id"?: never,"points": number,"reason": string,"revision"?: number,"rule_version": string,"season": number,"season_id"?: never,"source_id": string,"source_type": string,"squad_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"kind"?: string,"local_date"?: string,"month_id"?: never,"points"?: number,"reason"?: string,"revision"?: number,"rule_version"?: string,"season"?: number,"season_id"?: never,"source_id"?: string,"source_type"?: string,"squad_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "points_ledger_rule_version_fkey"
      columns: ["rule_version"]
isOneToOne: false
      referencedRelation: "scoring_rule_versions"
      referencedColumns: ["version"]
    },{
      foreignKeyName: "points_ledger_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "points_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_photo_reports": {
                  Row: {
                    "created_at": string,"id": string,"photo_path": string,"reason": string | null,"reporter_id": string,"resolved_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"photo_path": string,"reason"?: string | null,"reporter_id": string,"resolved_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"photo_path"?: string,"reason"?: string | null,"reporter_id"?: string,"resolved_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_photo_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_photo_reports_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_private": {
                  Row: {
                    "created_at": string,"hide_achievements": boolean,"hide_from_rankings": boolean,"home_timezone": string | null,"home_timezone_changed_at": string | null,"onboarding_answers": NonNullable<Json>,"onboarding_completed_at": string | null,"onboarding_flow_version": number | null,"onboarding_step": string | null,"training_environment": string | null,"updated_at": string,"user_id": string,"weekly_commitment": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hide_achievements"?: boolean,"hide_from_rankings"?: boolean,"home_timezone"?: string | null,"home_timezone_changed_at"?: string | null,"onboarding_answers"?: NonNullable<Json>,"onboarding_completed_at"?: string | null,"onboarding_flow_version"?: number | null,"onboarding_step"?: string | null,"training_environment"?: string | null,"updated_at"?: string,"user_id": string,"weekly_commitment"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"hide_achievements"?: boolean,"hide_from_rankings"?: boolean,"home_timezone"?: string | null,"home_timezone_changed_at"?: string | null,"onboarding_answers"?: NonNullable<Json>,"onboarding_completed_at"?: string | null,"onboarding_flow_version"?: number | null,"onboarding_step"?: string | null,"training_environment"?: string | null,"updated_at"?: string,"user_id"?: string,"weekly_commitment"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_private_onboarding_flow_version_fkey"
      columns: ["onboarding_flow_version"]
isOneToOne: false
      referencedRelation: "onboarding_flows"
      referencedColumns: ["version"]
    },{
      foreignKeyName: "profile_private_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"certified_at": string | null,"city": string | null,"city_id": number | null,"created_at": string,"display_name": string | null,"featured_achievement_id": string | null,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"certified_at"?: string | null,"city"?: string | null,"city_id"?: number | null,"created_at"?: string,"display_name"?: string | null,"featured_achievement_id"?: string | null,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"certified_at"?: string | null,"city"?: string | null,"city_id"?: number | null,"created_at"?: string,"display_name"?: string | null,"featured_achievement_id"?: string | null,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profiles_featured_achievement_id_fkey"
      columns: ["featured_achievement_id"]
isOneToOne: false
      referencedRelation: "athlete_achievements"
      referencedColumns: ["id"]
    }
                  ]
                },"push_config": {
                  Row: {
                    "enabled": boolean,"expo_url": string,"id": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"expo_url"?: string,"id"?: boolean
                  }
                  Update: {
                    "enabled"?: boolean,"expo_url"?: string,"id"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "platform": string,"token": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "platform": string,"token": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "platform"?: string,"token"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"revenuecat_events": {
                  Row: {
                    "app_user_id": string | null,"event_at": string | null,"id": string,"outcome": string,"payload": NonNullable<Json>,"received_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "app_user_id"?: string | null,"event_at"?: string | null,"id": string,"outcome": string,"payload": NonNullable<Json>,"received_at"?: string,"type": string
                  }
                  Update: {
                    "app_user_id"?: string | null,"event_at"?: string | null,"id"?: string,"outcome"?: string,"payload"?: NonNullable<Json>,"received_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"saved_meals": {
                  Row: {
                    "created_at": string,"id": string,"items": NonNullable<Json>,"last_used_at": string | null,"name": string,"use_count": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"items": NonNullable<Json>,"last_used_at"?: string | null,"name": string,"use_count"?: number,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"items"?: NonNullable<Json>,"last_used_at"?: string | null,"name"?: string,"use_count"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saved_meals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"scoring_rule_versions": {
                  Row: {
                    "active_from": string | null,"config": NonNullable<Json>,"created_at": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_from"?: string | null,"config": NonNullable<Json>,"created_at"?: string,"version": string
                  }
                  Update: {
                    "active_from"?: string | null,"config"?: NonNullable<Json>,"created_at"?: string,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                },"scoring_waiting_days": {
                  Row: {
                    "local_date": string,"paid": boolean | null,"resolved_at": string | null,"user_id": string,"waiting_since": string
                  }
                  ComputedFields: never
                  Insert: {
                    "local_date": string,"paid"?: boolean | null,"resolved_at"?: string | null,"user_id": string,"waiting_since"?: string
                  }
                  Update: {
                    "local_date"?: string,"paid"?: boolean | null,"resolved_at"?: string | null,"user_id"?: string,"waiting_since"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scoring_waiting_days_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"season_standings": {
                  Row: {
                    "board": string,"city_id": number | null,"country_code": string,"created_at": string,"id": number,"last_day": string,"members": number | null,"period_id": string,"place": string,"points": number,"rank": number,"scope": string,"squad_id": string | null,"total_ranked": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "board": string,"city_id"?: number | null,"country_code": string,"created_at"?: string,"id"?: never,"last_day": string,"members"?: number | null,"period_id": string,"place": string,"points": number,"rank": number,"scope": string,"squad_id"?: string | null,"total_ranked": number,"user_id"?: string | null
                  }
                  Update: {
                    "board"?: string,"city_id"?: number | null,"country_code"?: string,"created_at"?: string,"id"?: never,"last_day"?: string,"members"?: number | null,"period_id"?: string,"place"?: string,"points"?: number,"rank"?: number,"scope"?: string,"squad_id"?: string | null,"total_ranked"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_standings_period_id_fkey"
      columns: ["period_id"]
isOneToOne: false
      referencedRelation: "competition_periods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"social_comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"deleted_at": string | null,"hidden_at": string | null,"id": string,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"deleted_at"?: string | null,"hidden_at"?: string | null,"id"?: string,"post_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"deleted_at"?: string | null,"hidden_at"?: string | null,"id"?: string,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "social_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "social_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"social_likes": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "social_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "social_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"social_posts": {
                  Row: {
                    "athlete_achievement_id": string | null,"author_id": string,"award_id": string | null,"body": string | null,"card": Json | null,"city_id": number | null,"comment_count": number,"created_at": string,"deleted_at": string | null,"hidden_at": string | null,"id": string,"kind": string,"like_count": number,"media_height": number | null,"media_path": string | null,"media_seconds": number | null,"media_width": number | null,"poster_path": string | null,"squad_achievement_id": string | null,"squad_id": string | null,"visibility": string,"workout_session_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "athlete_achievement_id"?: string | null,"author_id": string,"award_id"?: string | null,"body"?: string | null,"card"?: Json | null,"city_id"?: number | null,"comment_count"?: number,"created_at"?: string,"deleted_at"?: string | null,"hidden_at"?: string | null,"id"?: string,"kind": string,"like_count"?: number,"media_height"?: number | null,"media_path"?: string | null,"media_seconds"?: number | null,"media_width"?: number | null,"poster_path"?: string | null,"squad_achievement_id"?: string | null,"squad_id"?: string | null,"visibility"?: string,"workout_session_id"?: string | null
                  }
                  Update: {
                    "athlete_achievement_id"?: string | null,"author_id"?: string,"award_id"?: string | null,"body"?: string | null,"card"?: Json | null,"city_id"?: number | null,"comment_count"?: number,"created_at"?: string,"deleted_at"?: string | null,"hidden_at"?: string | null,"id"?: string,"kind"?: string,"like_count"?: number,"media_height"?: number | null,"media_path"?: string | null,"media_seconds"?: number | null,"media_width"?: number | null,"poster_path"?: string | null,"squad_achievement_id"?: string | null,"squad_id"?: string | null,"visibility"?: string,"workout_session_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "social_posts_athlete_achievement_id_fkey"
      columns: ["athlete_achievement_id"]
isOneToOne: false
      referencedRelation: "athlete_achievements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_posts_award_id_fkey"
      columns: ["award_id"]
isOneToOne: false
      referencedRelation: "challenge_awards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_posts_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_posts_squad_achievement_id_fkey"
      columns: ["squad_achievement_id"]
isOneToOne: false
      referencedRelation: "squad_achievements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_posts_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_posts_workout_session_id_fkey"
      columns: ["workout_session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"social_reports": {
                  Row: {
                    "comment_id": string | null,"created_at": string,"id": string,"post_id": string | null,"reason": string | null,"reporter_id": string,"reviewed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "comment_id"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string | null,"reason"?: string | null,"reporter_id": string,"reviewed_at"?: string | null
                  }
                  Update: {
                    "comment_id"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string | null,"reason"?: string | null,"reporter_id"?: string,"reviewed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "social_reports_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "social_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_reports_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "social_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "social_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_achievements": {
                  Row: {
                    "award_key": string,"city_id": number | null,"country_code": string | null,"created_at": string,"criteria_version": number,"definition_key": string,"earned_at": string,"id": string,"period_id": string | null,"revoked_at": string | null,"revoked_reason": string | null,"scope": string | null,"source": NonNullable<Json>,"squad_id": string,"stats": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "award_key": string,"city_id"?: number | null,"country_code"?: string | null,"created_at"?: string,"criteria_version": number,"definition_key": string,"earned_at": string,"id"?: string,"period_id"?: string | null,"revoked_at"?: string | null,"revoked_reason"?: string | null,"scope"?: string | null,"source"?: NonNullable<Json>,"squad_id": string,"stats"?: NonNullable<Json>
                  }
                  Update: {
                    "award_key"?: string,"city_id"?: number | null,"country_code"?: string | null,"created_at"?: string,"criteria_version"?: number,"definition_key"?: string,"earned_at"?: string,"id"?: string,"period_id"?: string | null,"revoked_at"?: string | null,"revoked_reason"?: string | null,"scope"?: string | null,"source"?: NonNullable<Json>,"squad_id"?: string,"stats"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_achievements_definition_key_fkey"
      columns: ["definition_key"]
isOneToOne: false
      referencedRelation: "achievement_definitions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "squad_achievements_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_chat_reads": {
                  Row: {
                    "last_read_at": string,"squad_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_read_at"?: string,"squad_id": string,"user_id": string
                  }
                  Update: {
                    "last_read_at"?: string,"squad_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_chat_reads_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_chat_reads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_commitments": {
                  Row: {
                    "group_days": (number)[],"preferred_days": (number)[],"reminders": boolean,"rest_days": (number)[],"schedule": string | null,"squad_id": string,"updated_at": string,"updated_by": string | null,"version": number,"weekly_workouts": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "group_days"?: (number)[],"preferred_days"?: (number)[],"reminders"?: boolean,"rest_days"?: (number)[],"schedule"?: string | null,"squad_id": string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number,"weekly_workouts"?: number | null
                  }
                  Update: {
                    "group_days"?: (number)[],"preferred_days"?: (number)[],"reminders"?: boolean,"rest_days"?: (number)[],"schedule"?: string | null,"squad_id"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number,"weekly_workouts"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_commitments_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: true
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_commitments_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_follows": {
                  Row: {
                    "created_at": string,"follower_id": string,"squad_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"follower_id": string,"squad_id": string
                  }
                  Update: {
                    "created_at"?: string,"follower_id"?: string,"squad_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_follows_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_home_cities": {
                  Row: {
                    "city_id": number,"from_date": string,"from_season": number,"set_at": string,"set_by": string | null,"squad_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city_id": number,"from_date": string,"from_season": number,"set_at"?: string,"set_by"?: string | null,"squad_id": string
                  }
                  Update: {
                    "city_id"?: number,"from_date"?: string,"from_season"?: number,"set_at"?: string,"set_by"?: string | null,"squad_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_home_cities_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_home_cities_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_invite_codes": {
                  Row: {
                    "code": string,"created_at": string,"squad_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"squad_id": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"squad_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_invite_codes_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: true
      referencedRelation: "squads"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_join_requests": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"decided_by": string | null,"id": string,"note": string | null,"squad_id": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"id"?: string,"note"?: string | null,"squad_id": string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"id"?: string,"note"?: string | null,"squad_id"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_join_requests_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_join_requests_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_join_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_members": {
                  Row: {
                    "commitments_version": number,"id": string,"joined_at": string,"left_at": string | null,"left_reason": string | null,"role": string,"squad_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commitments_version"?: number,"id"?: string,"joined_at"?: string,"left_at"?: string | null,"left_reason"?: string | null,"role"?: string,"squad_id": string,"user_id": string
                  }
                  Update: {
                    "commitments_version"?: number,"id"?: string,"joined_at"?: string,"left_at"?: string | null,"left_reason"?: string | null,"role"?: string,"squad_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_members_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_message_reactions": {
                  Row: {
                    "created_at": string,"message_id": string,"reaction": string,"squad_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"message_id": string,"reaction": string,"squad_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"message_id"?: string,"reaction"?: string,"squad_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_message_reactions_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "chat_reports_awaiting_review"
      referencedColumns: ["message_id"]
    },{
      foreignKeyName: "squad_message_reactions_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "squad_messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_message_reactions_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_message_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_message_reports": {
                  Row: {
                    "created_at": string,"id": string,"message_id": string,"reason": string | null,"reporter_id": string,"resolved_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"message_id": string,"reason"?: string | null,"reporter_id": string,"resolved_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"message_id"?: string,"reason"?: string | null,"reporter_id"?: string,"resolved_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_message_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "chat_reports_awaiting_review"
      referencedColumns: ["message_id"]
    },{
      foreignKeyName: "squad_message_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "squad_messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_message_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_messages": {
                  Row: {
                    "body": string | null,"created_at": string,"deleted_at": string | null,"deleted_by": string | null,"id": string,"kind": string,"photo_height": number | null,"photo_path": string | null,"photo_width": number | null,"squad_id": string,"user_id": string,"workout": Json | null,"workout_session_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"deleted_by"?: string | null,"id"?: string,"kind"?: string,"photo_height"?: number | null,"photo_path"?: string | null,"photo_width"?: number | null,"squad_id": string,"user_id": string,"workout"?: Json | null,"workout_session_id"?: string | null
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"deleted_by"?: string | null,"id"?: string,"kind"?: string,"photo_height"?: number | null,"photo_path"?: string | null,"photo_width"?: number | null,"squad_id"?: string,"user_id"?: string,"workout"?: Json | null,"workout_session_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_messages_deleted_by_fkey"
      columns: ["deleted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_messages_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_messages_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_messages_workout_session_id_fkey"
      columns: ["workout_session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_photo_reports": {
                  Row: {
                    "created_at": string,"id": string,"photo_path": string,"reason": string | null,"reporter_id": string,"resolved_at": string | null,"squad_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"photo_path": string,"reason"?: string | null,"reporter_id": string,"resolved_at"?: string | null,"squad_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"photo_path"?: string,"reason"?: string | null,"reporter_id"?: string,"resolved_at"?: string | null,"squad_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_photo_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_photo_reports_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_rule_reports": {
                  Row: {
                    "created_at": string,"id": string,"reason": string | null,"reporter_id": string,"resolved_at": string | null,"rule_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"reason"?: string | null,"reporter_id": string,"resolved_at"?: string | null,"rule_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reason"?: string | null,"reporter_id"?: string,"resolved_at"?: string | null,"rule_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_rule_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_rule_reports_rule_id_fkey"
      columns: ["rule_id"]
isOneToOne: false
      referencedRelation: "squad_rules"
      referencedColumns: ["id"]
    }
                  ]
                },"squad_rules": {
                  Row: {
                    "body": string,"created_at": string,"created_by": string | null,"id": string,"kind": string,"position": number,"removed_at": string | null,"removed_by_moderator": boolean,"squad_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind": string,"position"?: number,"removed_at"?: string | null,"removed_by_moderator"?: boolean,"squad_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: string,"position"?: number,"removed_at"?: string | null,"removed_by_moderator"?: boolean,"squad_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "squad_rules_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_rules_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    }
                  ]
                },"squads": {
                  Row: {
                    "archived_at": string | null,"city": string,"city_id": number | null,"created_at": string,"created_by": string | null,"description": string | null,"id": string,"name": string,"photo_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"city": string,"city_id"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"name": string,"photo_path"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"city"?: string,"city_id"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"name"?: string,"photo_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "squads_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"strength_prefs": {
                  Row: {
                    "prefs": NonNullable<Json>,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "prefs": NonNullable<Json>,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "prefs"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "strength_prefs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"strength_sets": {
                  Row: {
                    "after_finish": boolean,"client_at": string | null,"client_set_id": string,"deleted_at": string | null,"duration_s": number | null,"effective_at": string,"exercise": string,"id": string,"offline": boolean,"reps": number | null,"server_at": string,"session_id": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "after_finish"?: boolean,"client_at"?: string | null,"client_set_id": string,"deleted_at"?: string | null,"duration_s"?: number | null,"effective_at": string,"exercise": string,"id"?: string,"offline"?: boolean,"reps"?: number | null,"server_at"?: string,"session_id": string,"weight_kg"?: number | null
                  }
                  Update: {
                    "after_finish"?: boolean,"client_at"?: string | null,"client_set_id"?: string,"deleted_at"?: string | null,"duration_s"?: number | null,"effective_at"?: string,"exercise"?: string,"id"?: string,"offline"?: boolean,"reps"?: number | null,"server_at"?: string,"session_id"?: string,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "strength_sets_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"training_places": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"location_check": boolean,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"location_check"?: boolean,"name": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"location_check"?: boolean,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_places_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_follows": {
                  Row: {
                    "created_at": string,"followed_id": string,"follower_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"followed_id": string,"follower_id": string
                  }
                  Update: {
                    "created_at"?: string,"followed_id"?: string,"follower_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_follows_followed_id_fkey"
      columns: ["followed_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"water_days": {
                  Row: {
                    "local_date": string,"ml": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "local_date": string,"ml": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "local_date"?: string,"ml"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "water_days_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"weight_entries": {
                  Row: {
                    "created_at": string,"local_date": string,"user_id": string,"weight_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"local_date": string,"user_id": string,"weight_kg": number
                  }
                  Update: {
                    "created_at"?: string,"local_date"?: string,"user_id"?: string,"weight_kg"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "weight_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_evidence": {
                  Row: {
                    "active_seconds": number | null,"activity": string | null,"device_name": string | null,"distance_m": number | null,"ended_at": string,"energy_kcal": number | null,"external_record_id": string,"hr_avg": number | null,"hr_max": number | null,"hr_min": number | null,"hr_minutes": number | null,"hr_samples": number | null,"id": string,"overlap": number,"provider": string,"received_at": string,"session_id": string,"source_bundle_id": string,"source_name": string | null,"started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_seconds"?: number | null,"activity"?: string | null,"device_name"?: string | null,"distance_m"?: number | null,"ended_at": string,"energy_kcal"?: number | null,"external_record_id": string,"hr_avg"?: number | null,"hr_max"?: number | null,"hr_min"?: number | null,"hr_minutes"?: number | null,"hr_samples"?: number | null,"id"?: string,"overlap": number,"provider": string,"received_at"?: string,"session_id": string,"source_bundle_id": string,"source_name"?: string | null,"started_at": string
                  }
                  Update: {
                    "active_seconds"?: number | null,"activity"?: string | null,"device_name"?: string | null,"distance_m"?: number | null,"ended_at"?: string,"energy_kcal"?: number | null,"external_record_id"?: string,"hr_avg"?: number | null,"hr_max"?: number | null,"hr_min"?: number | null,"hr_minutes"?: number | null,"hr_samples"?: number | null,"id"?: string,"overlap"?: number,"provider"?: string,"received_at"?: string,"session_id"?: string,"source_bundle_id"?: string,"source_name"?: string | null,"started_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_evidence_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_metrics": {
                  Row: {
                    "computed_at": string,"metric": string,"provenance": string,"session_id": string,"source": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "computed_at"?: string,"metric": string,"provenance": string,"session_id": string,"source": string,"value": number
                  }
                  Update: {
                    "computed_at"?: string,"metric"?: string,"provenance"?: string,"session_id"?: string,"source"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_metrics_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_motion_samples": {
                  Row: {
                    "bucket_start": string,"received_at": string,"seconds": number,"session_id": string,"steps": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket_start": string,"received_at"?: string,"seconds": number,"session_id": string,"steps": number
                  }
                  Update: {
                    "bucket_start"?: string,"received_at"?: string,"seconds"?: number,"session_id"?: string,"steps"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_motion_samples_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_places": {
                  Row: {
                    "created_at": string,"location_checked": boolean,"place_id": string | null,"place_kind": string,"place_name": string,"session_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"location_checked"?: boolean,"place_id"?: string | null,"place_kind": string,"place_name": string,"session_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"location_checked"?: boolean,"place_id"?: string | null,"place_kind"?: string,"place_name"?: string,"session_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_places_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "training_places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_places_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_places_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_reviews": {
                  Row: {
                    "decided_at": string,"decision": string,"id": number,"reason": string,"reviewer": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "decided_at"?: string,"decision": string,"id"?: never,"reason": string,"reviewer": string,"session_id": string
                  }
                  Update: {
                    "decided_at"?: string,"decision"?: string,"id"?: never,"reason"?: string,"reviewer"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_reviews_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_route_points": {
                  Row: {
                    "accuracy_m": number | null,"altitude_m": number | null,"latitude": number,"longitude": number,"mocked": boolean,"received_at": string,"recorded_at": string,"session_id": string,"speed_ms": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accuracy_m"?: number | null,"altitude_m"?: number | null,"latitude": number,"longitude": number,"mocked"?: boolean,"received_at"?: string,"recorded_at": string,"session_id": string,"speed_ms"?: number | null
                  }
                  Update: {
                    "accuracy_m"?: number | null,"altitude_m"?: number | null,"latitude"?: number,"longitude"?: number,"mocked"?: boolean,"received_at"?: string,"recorded_at"?: string,"session_id"?: string,"speed_ms"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_route_points_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_scores": {
                  Row: {
                    "base": number,"categories": (string)[],"detail": NonNullable<Json>,"factor": number,"merged_into": string | null,"performance": number,"rule_version": string,"scored_at": string,"session_id": string,"status": string,"total": number,"verification": number
                  }
                  ComputedFields: never
                  Insert: {
                    "base"?: number,"categories"?: (string)[],"detail"?: NonNullable<Json>,"factor"?: number,"merged_into"?: string | null,"performance"?: number,"rule_version": string,"scored_at"?: string,"session_id": string,"status": string,"total"?: number,"verification"?: number
                  }
                  Update: {
                    "base"?: number,"categories"?: (string)[],"detail"?: NonNullable<Json>,"factor"?: number,"merged_into"?: string | null,"performance"?: number,"rule_version"?: string,"scored_at"?: string,"session_id"?: string,"status"?: string,"total"?: number,"verification"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_scores_merged_into_fkey"
      columns: ["merged_into"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_scores_rule_version_fkey"
      columns: ["rule_version"]
isOneToOne: false
      referencedRelation: "scoring_rule_versions"
      referencedColumns: ["version"]
    },{
      foreignKeyName: "workout_scores_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_session_events": {
                  Row: {
                    "client_at": string | null,"client_event_id": string,"device_id": string | null,"effective_at": string,"id": number,"kind": string,"offline": boolean,"server_at": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_at"?: string | null,"client_event_id": string,"device_id"?: string | null,"effective_at": string,"id"?: never,"kind": string,"offline"?: boolean,"server_at"?: string,"session_id": string
                  }
                  Update: {
                    "client_at"?: string | null,"client_event_id"?: string,"device_id"?: string | null,"effective_at"?: string,"id"?: never,"kind"?: string,"offline"?: boolean,"server_at"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_session_events_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_sessions": {
                  Row: {
                    "active_seconds": number | null,"activity": string,"activity_name": string | null,"client_session_id": string,"created_at": string,"device_id": string | null,"ended_at": string | null,"home_timezone": string,"id": string,"local_date": string,"origin": string,"source_activity": string | null,"squad_id": string | null,"started_at": string,"started_offline": boolean,"state": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active_seconds"?: number | null,"activity": string,"activity_name"?: string | null,"client_session_id": string,"created_at"?: string,"device_id"?: string | null,"ended_at"?: string | null,"home_timezone": string,"id"?: string,"local_date": string,"origin"?: string,"source_activity"?: string | null,"squad_id"?: string | null,"started_at": string,"started_offline"?: boolean,"state"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "active_seconds"?: number | null,"activity"?: string,"activity_name"?: string | null,"client_session_id"?: string,"created_at"?: string,"device_id"?: string | null,"ended_at"?: string | null,"home_timezone"?: string,"id"?: string,"local_date"?: string,"origin"?: string,"source_activity"?: string | null,"squad_id"?: string | null,"started_at"?: string,"started_offline"?: boolean,"state"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_sessions_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "chat_reports_awaiting_review": {
                  Row: {
                    "author_id": string,"body": string | null,"deleted_at": string | null,"kind": string,"message_id": string,"reason": string | null,"report_id": string,"reported_at": string,"squad_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "squad_messages_squad_id_fkey"
      columns: ["squad_id"]
isOneToOne: false
      referencedRelation: "squads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "squad_messages_user_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dm_reports_awaiting_review": {
                  Row: {
                    "author_id": string,"body": string | null,"deleted_at": string | null,"message_id": string,"reason": string | null,"report_id": string,"reported_at": string,"thread_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "dm_messages_sender_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dm_messages_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "dm_threads"
      referencedColumns: ["id"]
    }
                  ]
                },"photo_reports_awaiting_review": {
                  Row: {
                    "photo_path": string,"reason": string | null,"report_id": string,"reported_at": string,"still_current": boolean | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "profile_photo_reports_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"social_reports_awaiting_review": {
                  Row: {
                    "author_id": string | null,"comment_id": string | null,"hidden": boolean | null,"kind": string,"media_path": string | null,"post_id": string | null,"reason": string | null,"report_id": string,"reported_at": string,"reports": number | null,"text": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "social_reports_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "social_comments"
      referencedColumns: ["id"]
    }
                  ]
                },"workouts_awaiting_review": {
                  Row: {
                    "active_minutes": number | null,"activity": string,"athlete": string | null,"flagged_at": string,"flagged_because": string | null,"gps_coverage": number | null,"gps_km": number | null,"gps_km_thrown_out": number | null,"health_app_source": string | null,"local_date": string,"session_id": string,"steps": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "workout_scores_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "achievement_progress":
{ Args: Record<PropertyKey, never>; Returns: {
              "accepted_workouts": number,"weeks_in_a_row": number
            }[]
                           },
"achievements_visible":
{ Args: { "target": string }; Returns: boolean
                           },
"acknowledge_squad_commitments":
{ Args: { "seen_version": number }; Returns: undefined
                           },
"add_motion_samples":
{ Args: { "samples": Json,"session_id": string }; Returns: number
                           },
"add_route_points":
{ Args: { "points": Json,"session_id": string }; Returns: number
                           },
"add_social_comment":
{ Args: { "body": string,"target": string }; Returns: string
                           },
"apply_revenuecat_event":
{ Args: { "event": Json }; Returns: string
                           },
"athlete_city_for":
{ Args: { "season": number,"target": string }; Returns: number
                           },
"athlete_city_on":
{ Args: { "on_date": string,"target": string }; Returns: number
                           },
"athlete_standings":
{ Args: { "max_rows"?: number,"scope"?: string,"season": number }; Returns: {
              "avatar_path": string,"city": string,"display_name": string,"is_me": boolean,"points": number,"rank": number,"user_id": string
            }[]
                           },
"attach_workout_evidence":
{ Args: { "evidence": Json,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string | null,
"device_name": string | null,
"distance_m": number | null,
"ended_at": string,
"energy_kcal": number | null,
"external_record_id": string,
"hr_avg": number | null,
"hr_max": number | null,
"hr_min": number | null,
"hr_minutes": number | null,
"hr_samples": number | null,
"id": string,
"overlap": number,
"provider": string,
"received_at": string,
"session_id": string,
"source_bundle_id": string,
"source_name": string | null,
"started_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "workout_evidence"
        isOneToOne: true
        isSetofReturn: false
      } },
"award_athlete_achievements":
{ Args: { "target": string }; Returns: undefined
                           },
"award_squad_achievements":
{ Args: { "target": string }; Returns: undefined
                           },
"begin_food_scan":
{ Args: { "kind": string }; Returns: number
                           },
"block_user":
{ Args: { "target": string }; Returns: undefined
                           },
"can_see_squad_photo":
{ Args: { "path": string }; Returns: boolean
                           },
"cancel_join_request":
{ Args: { "request_id": string }; Returns: undefined
                           },
"cancel_workout":
{ Args: { "client_at"?: string,"client_event_id": string,"device_id"?: string,"expected_version": number,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } },
"captains_squad_folder":
{ Args: { "folder": string }; Returns: boolean
                           },
"certified_athletes":
{ Args: { "ids": (string)[] }; Returns: {
              "user_id": string
            }[]
                           },
"challenge_active_rule":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"challenge_evaluate":
{ Args: { "target_date": string,"target_user": string }; Returns: undefined
                           },
"challenge_in_squad_at":
{ Args: { "at": string,"target_squad": string,"target_user": string }; Returns: boolean
                           },
"challenge_join_at":
{ Args: { "at": string,"target_challenge": string,"target_user": string,"which_week": string }; Returns: {
              "accepted_workouts": number,
"challenge_id": string,
"distance_m": NonNullable<Json>,
"evaluated_at": string | null,
"home_timezone": string,
"id": string,
"joined_at": string,
"squad_id": string | null,
"tier": string | null,
"user_id": string,
"week_ends_at": string,
"week_start": string,
"week_starts_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenge_participants"
        isOneToOne: true
        isSetofReturn: false
      } },
"challenge_limits":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"challenge_progress":
{ Args: { "goals": Json,"in_squad": string,"since": string,"target_user": string,"target_week": string }; Returns: Record<string, unknown>
                           },
"challenge_reconcile":
{ Args: { "on_date": string,"target_user": string,"target_week": string }; Returns: undefined
                           },
"challenge_squad_status":
{ Args: { "target_challenge": string,"target_squad": string,"target_week": string }; Returns: Record<string, unknown>
                           },
"challenge_week_start":
{ Args: { "d": string }; Returns: string
                           },
"chat_my_squad":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"chat_rate_limit":
{ Args: { "target_user": string }; Returns: undefined
                           },
"city_label":
{ Args: { "target": number }; Returns: string
                           },
"competition_now":
{ Args: { "on_date"?: string }; Returns: {
              "days_left": number,"ends_on": string,"final_at": string,"id": string,"kind": string,"name": string,"points_paused": boolean,"progress": number,"ranked": boolean,"season_type": string,"starts_on": string,"status": string,"titles": boolean,"today": string,"year": number
            }[]
                           },
"complete_onboarding":
{ Args: { "answers": Json,"city_id": number,"display_name": string,"flow_version": number,"home_timezone": string,"weekly_commitment": number }; Returns: undefined
                           },
"contains_blocked_term":
{ Args: { "t": string }; Returns: boolean
                           },
"correct_workout_points":
{ Args: { "approved_by": string,"new_total": number,"reason": string,"requested_by": string,"target": string }; Returns: undefined
                           },
"create_social_post":
{ Args: { "body"?: string,"kind": string,"media_height"?: number,"media_path"?: string,"media_seconds"?: number,"media_width"?: number,"poster_path"?: string,"visibility"?: string }; Returns: string
                           },
"create_squad":
{ Args: { "squad_city_id": number,"squad_description"?: string,"squad_name": string }; Returns: string
                           },
"decide_join_request":
{ Args: { "approve": boolean,"request_id": string }; Returns: undefined
                           },
"delete_dm":
{ Args: { "target": string }; Returns: undefined
                           },
"delete_meal":
{ Args: { "meal_id": string }; Returns: undefined
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"delete_social_comment":
{ Args: { "target": string }; Returns: undefined
                           },
"delete_social_post":
{ Args: { "target": string }; Returns: (string)[]
                           },
"delete_squad_message":
{ Args: { "target": string }; Returns: undefined
                           },
"delete_strength_set":
{ Args: { "session_id": string,"set_id": string }; Returns: undefined
                           },
"dm_can_message":
{ Args: { "target": string }; Returns: boolean
                           },
"dm_is_participant":
{ Args: { "target_thread": string,"target_user": string }; Returns: boolean
                           },
"dm_mutual":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"dm_thread_info":
{ Args: { "thread": string }; Returns: {
              "can_send": boolean,"other_avatar": string,"other_id": string,"other_name": string
            }[]
                           },
"end_membership":
{ Args: { "member_user": string,"reason": string }; Returns: undefined
                           },
"enqueue_notification":
{ Args: { "body": string,"dedupe_key": string,"kind": string,"target": string,"title": string,"url": string }; Returns: boolean
                           },
"ensure_competition_periods":
{ Args: { "through"?: string }; Returns: number
                           },
"expire_stale_workouts":
{ Args: { "target_user": string }; Returns: undefined
                           },
"featured_badges":
{ Args: { "ids": (string)[] }; Returns: {
              "achievement_id": string,"artwork": string,"definition_key": string,"name": string,"period_id": string,"user_id": string
            }[]
                           },
"finalize_due_periods":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"finalize_month":
{ Args: { "announce"?: boolean,"target": string }; Returns: number
                           },
"finalize_season":
{ Args: { "announce"?: boolean,"target": string }; Returns: number
                           },
"finish_workout":
{ Args: { "client_at"?: string,"client_event_id": string,"device_id"?: string,"expected_version": number,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } },
"follow_squad":
{ Args: { "target": string }; Returns: undefined
                           },
"follow_user":
{ Args: { "target": string }; Returns: undefined
                           },
"generate_invite_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"geo_distance_m":
{ Args: { "lat1": number,"lat2": number,"lng1": number,"lng2": number }; Returns: number
                           },
"get_open_workout":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: false
        isSetofReturn: true
      } },
"hall_of_fame":
{ Args: { "scope": string }; Returns: {
              "avatar_path": string,"board": string,"name": string,"period_id": string,"period_name": string,"place": string,"place_rank": number,"points": number,"subject_id": string
            }[]
                           },
"has_nutrition":
{ Args: { "who": string }; Returns: boolean
                           },
"has_waiting_days":
{ Args: { "first_day": string,"last_day": string }; Returns: boolean
                           },
"health_records_removed":
{ Args: { "record_ids": (string)[] }; Returns: number
                           },
"import_health_workout":
{ Args: { "activity": string,"evidence": Json }; Returns: {
              "session_id": string,"status": string
            }[]
                           },
"is_current_avatar":
{ Args: { "path": string }; Returns: boolean
                           },
"is_current_member":
{ Args: { "target_squad": string,"target_user": string }; Returns: boolean
                           },
"is_current_squad_photo":
{ Args: { "path": string }; Returns: boolean
                           },
"is_moderator":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_squad_captain":
{ Args: { "target_squad": string }; Returns: boolean
                           },
"is_squad_member":
{ Args: { "target_squad": string }; Returns: boolean
                           },
"issue_championships":
{ Args: { "announce": boolean,"target": string }; Returns: number
                           },
"join_challenge":
{ Args: { "challenge": string,"week"?: string }; Returns: {
              "accepted_workouts": number,
"challenge_id": string,
"distance_m": NonNullable<Json>,
"evaluated_at": string | null,
"home_timezone": string,
"id": string,
"joined_at": string,
"squad_id": string | null,
"tier": string | null,
"user_id": string,
"week_ends_at": string,
"week_start": string,
"week_starts_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenge_participants"
        isOneToOne: true
        isSetofReturn: false
      } },
"leaderboard":
{ Args: { "board": string,"page"?: number,"page_size"?: number,"period"?: string,"scope": string }; Returns: {
              "avatar_path": string,"city": string,"country": string,"is_me": boolean,"is_ranked": boolean,"members": number,"name": string,"period_id": string,"period_kind": string,"period_name": string,"points": number,"points_to_next": number,"previous_rank": number,"rank": number,"subject_id": string,"total_ranked": number
            }[]
                           },
"leave_squad":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"local_today":
{ Args: { "target_user": string }; Returns: string
                           },
"log_strength_set":
{ Args: { "client_at"?: string,"client_set_id": string,"duration_s"?: number,"exercise": string,"reps": number,"session_id": string,"weight_kg"?: number }; Returns: {
              "after_finish": boolean,
"client_at": string | null,
"client_set_id": string,
"deleted_at": string | null,
"duration_s": number | null,
"effective_at": string,
"exercise": string,
"id": string,
"offline": boolean,
"reps": number | null,
"server_at": string,
"session_id": string,
"weight_kg": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "strength_sets"
        isOneToOne: true
        isSetofReturn: false
      } },
"mark_dm_read":
{ Args: { "thread": string }; Returns: undefined
                           },
"mark_squad_chat_read":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mod_add_blocked_term":
{ Args: { "term": string }; Returns: undefined
                           },
"mod_blocked_terms":
{ Args: Record<PropertyKey, never>; Returns: {
              "added_at": string,"term": string
            }[]
                           },
"mod_dismiss_reports":
{ Args: { "kind": string,"note"?: string,"target": string }; Returns: undefined
                           },
"mod_log":
{ Args: { "max_rows"?: number }; Returns: {
              "action": string,"created_at": string,"moderator": string,"note": string,"snapshot": Json,"target_id": string,"target_kind": string
            }[]
                           },
"mod_overview":
{ Args: Record<PropertyKey, never>; Returns: {
              "chat": number,"dm": number,"moderator_name": string,"profile_photos": number,"social": number,"squad_photos": number,"squad_rules": number,"suspended": number,"workouts": number
            }[]
                           },
"mod_record":
{ Args: { "action": string,"note": string,"snapshot": Json,"target_id": string,"target_kind": string }; Returns: undefined
                           },
"mod_remove_blocked_term":
{ Args: { "term": string }; Returns: undefined
                           },
"mod_remove_content":
{ Args: { "kind": string,"note"?: string,"target": string }; Returns: Json
                           },
"mod_rename":
{ Args: { "kind": string,"new_name": string,"note"?: string,"target": string }; Returns: undefined
                           },
"mod_reports":
{ Args: Record<PropertyKey, never>; Returns: {
              "author_id": string,"author_name": string,"content": string,"context": string,"first_reported": string,"hidden": boolean,"kind": string,"last_reported": string,"media_bucket": string,"media_path": string,"reasons": (string)[],"removed": boolean,"report_count": number,"target_id": string
            }[]
                           },
"mod_review_workout":
{ Args: { "decision": string,"reason": string,"target": string }; Returns: undefined
                           },
"mod_search_accounts":
{ Args: { "q"?: string }; Returns: {
              "certified": boolean,"city": string,"created_at": string,"display_name": string,"email": string,"id": string,"posts": number,"reports_against": number,"squad": string,"suspended": boolean,"suspension_reason": string
            }[]
                           },
"mod_set_certified":
{ Args: { "certified": boolean,"target": string }; Returns: undefined
                           },
"mod_set_suspended":
{ Args: { "reason"?: string,"suspended": boolean,"target": string }; Returns: undefined
                           },
"mod_workouts":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_minutes": number,"activity": string,"athlete": string,"flagged_at": string,"flagged_because": string,"gps_coverage": number,"gps_km": number,"gps_km_thrown_out": number,"health_app_source": string,"local_date": string,"session_id": string,"steps": number
            }[]
                           },
"moderation_normalize":
{ Args: { "t": string }; Returns: string
                           },
"month_id_of":
{ Args: { "d": string }; Returns: string
                           },
"month_weeks":
{ Args: { "ends_on": string,"starts_on": string }; Returns: string[]
                           },
"my_athlete_place":
{ Args: Record<PropertyKey, never>; Returns: {
              "city": string,"city_id": number,"country": string,"country_code": string
            }[]
                           },
"my_blocked_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_path": string,"blocked_at": string,"display_name": string,"id": string
            }[]
                           },
"my_challenges":
{ Args: Record<PropertyKey, never>; Returns: {
              "accepted_workouts": number,"challenge_id": string,"config": Json,"description": string,"distance_m": Json,"join_blocked": string,"join_closes_at": string,"joined": boolean,"joined_next_week": boolean,"kind": string,"points": number,"scoring_on": boolean,"squad_qualified": number,"squad_required": number,"squad_roster": number,"tier": string,"title": string,"week_ends_at": string,"week_start": string
            }[]
                           },
"my_current_squad":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_dm_inbox":
{ Args: Record<PropertyKey, never>; Returns: {
              "can_send": boolean,"last_at": string,"last_body": string,"last_from_me": boolean,"other_avatar": string,"other_id": string,"other_name": string,"thread_id": string,"unread": number
            }[]
                           },
"my_dm_unread":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"my_fuel":
{ Args: { "season": number }; Returns: {
              "days": number,"week_start": string,"xp": number
            }[]
                           },
"my_fuel_in":
{ Args: { "period"?: string }; Returns: {
              "days": number,"week_start": string,"xp": number
            }[]
                           },
"my_progress":
{ Args: { "season": number }; Returns: {
              "all_time_workouts": number,"best_streak": number,"counted_workouts": number,"goal_streak": number,"season_points": number,"season_workouts": number,"weekly_goal": number,"weeks": Json
            }[]
                           },
"my_progress_in":
{ Args: { "period"?: string }; Returns: {
              "all_time_workouts": number,"best_streak": number,"counted_workouts": number,"ends_on": string,"goal_streak": number,"lifetime_points": number,"period_id": string,"period_name": string,"period_points": number,"period_workouts": number,"starts_on": string,"weekly_goal": number,"weeks": Json
            }[]
                           },
"my_season_points":
{ Args: { "season": number }; Returns: number
                           },
"my_squad_chat_unread":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"my_squad_home_city":
{ Args: Record<PropertyKey, never>; Returns: {
              "city": string,"city_id": number,"next_city": string,"next_city_id": number,"next_from_date": string,"next_from_season": number,"next_season_name": string
            }[]
                           },
"my_standings_place":
{ Args: Record<PropertyKey, never>; Returns: {
              "city": string,"city_id": number,"country": string,"country_code": string
            }[]
                           },
"notification_activity_words":
{ Args: { "activity": string,"name"?: string }; Returns: string
                           },
"notification_send_time":
{ Args: { "at"?: string,"target": string }; Returns: string
                           },
"nutrition_access":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"open_dm":
{ Args: { "target": string }; Returns: string
                           },
"pause_workout":
{ Args: { "client_at"?: string,"client_event_id": string,"device_id"?: string,"expected_version": number,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } },
"period_bounds":
{ Args: { "period_id": string }; Returns: {
              "ends_on": string,"kind": string,"starts_on": string
            }[]
                           },
"period_final_at":
{ Args: { "period_id": string }; Returns: string
                           },
"period_name":
{ Args: { "period_id": string }; Returns: string
                           },
"platform_activity_name":
{ Args: { "code": string,"provider": string }; Returns: string
                           },
"preview_squad":
{ Args: { "invite_code": string }; Returns: {
              "city": string,"is_full": boolean,"member_count": number,"name": string,"squad_id": string
            }[]
                           },
"process_push_responses":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"profile_avatars":
{ Args: { "ids": (string)[] }; Returns: {
              "avatar_path": string,"user_id": string
            }[]
                           },
"push_message":
{ Args: { "o": Omit<Database["public"]['Tables']["notification_outbox"]['Row'], Database["public"]['Tables']["notification_outbox"]['ComputedFields']>,"token": string }; Returns: Json
                           },
"queue_scheduled_notifications":
{ Args: { "at"?: string }; Returns: number
                           },
"recap_season_id":
{ Args: { "period": string,"today": string }; Returns: string
                           },
"recap_status":
{ Args: { "pid": string,"today": string }; Returns: string
                           },
"recheck_workout_heart_rate":
{ Args: { "heart": Json,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string | null,
"device_name": string | null,
"distance_m": number | null,
"ended_at": string,
"energy_kcal": number | null,
"external_record_id": string,
"hr_avg": number | null,
"hr_max": number | null,
"hr_min": number | null,
"hr_minutes": number | null,
"hr_samples": number | null,
"id": string,
"overlap": number,
"provider": string,
"received_at": string,
"session_id": string,
"source_bundle_id": string,
"source_name": string | null,
"started_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "workout_evidence"
        isOneToOne: true
        isSetofReturn: false
      } },
"record_active_seconds":
{ Args: { "claimed": number,"ended": string,"started": string }; Returns: number
                           },
"refresh_workout_metrics":
{ Args: { "target": string }; Returns: undefined
                           },
"regenerate_invite_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"register_push_token":
{ Args: { "platform": string,"token": string }; Returns: undefined
                           },
"release_waiting_days":
{ Args: { "changed_by": string,"max_days"?: number,"pay": boolean,"reason": string }; Returns: number
                           },
"remove_squad_member":
{ Args: { "member_user": string }; Returns: undefined
                           },
"report_dm":
{ Args: { "reason"?: string,"target": string }; Returns: undefined
                           },
"report_profile_photo":
{ Args: { "path": string,"reason"?: string }; Returns: undefined
                           },
"report_social":
{ Args: { "comment"?: string,"post"?: string,"reason"?: string }; Returns: undefined
                           },
"report_squad_message":
{ Args: { "reason"?: string,"target": string }; Returns: undefined
                           },
"report_squad_photo":
{ Args: { "path": string,"reason"?: string }; Returns: undefined
                           },
"report_squad_rule":
{ Args: { "reason"?: string,"rule": string }; Returns: undefined
                           },
"request_to_join":
{ Args: { "invite_code": string,"note"?: string }; Returns: string
                           },
"require_moderator":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"require_user":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"require_user_uid":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"rescore_my_workout":
{ Args: { "target": string }; Returns: undefined
                           },
"resolve_period":
{ Args: { "period": string,"today": string }; Returns: {
              "ends_on": string,"id": string,"kind": string,"name": string,"ref_date": string,"starts_on": string
            }[]
                           },
"resume_workout":
{ Args: { "client_at"?: string,"client_event_id": string,"device_id"?: string,"expected_version": number,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } },
"review_workout":
{ Args: { "decision": string,"reason": string,"reviewer": string,"target": string }; Returns: {
              "base": number,
"categories": (string)[],
"detail": NonNullable<Json>,
"factor": number,
"merged_into": string | null,
"performance": number,
"rule_version": string,
"scored_at": string,
"session_id": string,
"status": string,
"total": number,
"verification": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_scores"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_meal":
{ Args: { "meal": Json }; Returns: string
                           },
"save_onboarding_progress":
{ Args: { "answers": Json,"current_step": string,"flow_version": number }; Returns: undefined
                           },
"score_day":
{ Args: { "target_date": string,"target_user": string }; Returns: undefined
                           },
"score_workout_day":
{ Args: { "target": string }; Returns: undefined
                           },
"score_workouts_of_day":
{ Args: { "target_date": string,"target_user": string }; Returns: undefined
                           },
"scoring_performance":
{ Args: { "active_seconds": number,"activity": string,"cfg": Json,"distance_m": number,"live_sets": number }; Returns: Record<string, unknown>
                           },
"scoring_ramp":
{ Args: { "full_at": number,"x": number,"zero": number }; Returns: number
                           },
"scoring_version_for":
{ Args: { "workout": string }; Returns: string
                           },
"search_cities":
{ Args: { "max_rows"?: number,"query": string }; Returns: {
              "country": string,"country_code": string,"id": number,"name": string,"population": number,"region": string
            }[]
                           },
"search_foods":
{ Args: { "max_rows"?: number,"q": string }; Returns: {
              "carbs_100g": number,
"category": string | null,
"fat_100g": number,
"fiber_100g": number | null,
"id": number,
"kcal_100g": number,
"name": string,
"portions": NonNullable<Json>,
"protein_100g": number,
"source": string,
"source_id": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "foods"
        isOneToOne: false
        isSetofReturn: true
      } },
"season_end_of":
{ Args: { "d": string }; Returns: string
                           },
"season_id_of":
{ Args: { "d": string }; Returns: string
                           },
"season_is_closed":
{ Args: { "on_date": string }; Returns: boolean
                           },
"season_now":
{ Args: { "target_user": string }; Returns: number
                           },
"season_recap":
{ Args: { "period"?: string }; Returns: {
              "active_days": number,"active_minutes": number,"best_week": number,"by_week": (number)[],"city": string,"city_rank": number,"city_ranked": number,"country": string,"country_rank": number,"country_ranked": number,"period_id": string,"period_name": string,"points": number,"status": string,"titles": (string)[],"top_activity": string,"top_activity_name": string,"weeks_active": number,"workouts": number
            }[]
                           },
"season_start_of":
{ Args: { "d": string }; Returns: string
                           },
"season_type_of":
{ Args: { "d": string }; Returns: string
                           },
"season_year_of":
{ Args: { "d": string }; Returns: number
                           },
"send_dm":
{ Args: { "body": string,"thread": string }; Returns: {
              "body": string | null,
"created_at": string,
"deleted_at": string | null,
"id": string,
"sender_id": string,
"thread_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "dm_messages"
        isOneToOne: true
        isSetofReturn: false
      } },
"send_due_notifications":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"send_squad_message":
{ Args: { "body": string }; Returns: {
              "body": string | null,
"created_at": string,
"deleted_at": string | null,
"deleted_by": string | null,
"id": string,
"kind": string,
"photo_height": number | null,
"photo_path": string | null,
"photo_width": number | null,
"squad_id": string,
"user_id": string,
"workout": Json | null,
"workout_session_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "squad_messages"
        isOneToOne: true
        isSetofReturn: false
      } },
"send_squad_photo":
{ Args: { "body"?: string,"height": number,"path": string,"width": number }; Returns: {
              "body": string | null,
"created_at": string,
"deleted_at": string | null,
"deleted_by": string | null,
"id": string,
"kind": string,
"photo_height": number | null,
"photo_path": string | null,
"photo_width": number | null,
"squad_id": string,
"user_id": string,
"workout": Json | null,
"workout_session_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "squad_messages"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_competition_switch":
{ Args: { "changed_by": string,"name": string,"reason": string,"value": string }; Returns: undefined
                           },
"set_featured_achievement":
{ Args: { "achievement": string }; Returns: undefined
                           },
"set_home_timezone":
{ Args: { "tz": string }; Returns: undefined
                           },
"set_my_avatar":
{ Args: { "path": string }; Returns: string
                           },
"set_period_titles":
{ Args: { "changed_by": string,"give": boolean,"reason": string,"target": string }; Returns: number
                           },
"set_scoring_active":
{ Args: { "starting": string,"target_version": string }; Returns: undefined
                           },
"set_squad_commitments":
{ Args: { "consequence": string,"group_days": (number)[],"preferred_days": (number)[],"reminders": boolean,"rest_days": (number)[],"rules": (string)[],"schedule": string,"weekly_workouts": number }; Returns: number
                           },
"set_squad_home_city":
{ Args: { "new_city": number }; Returns: {
              "city": string,"from_season": number
            }[]
                           },
"set_squad_photo":
{ Args: { "path": string }; Returns: string
                           },
"set_workout_place":
{ Args: { "location_checked"?: boolean,"place": string,"session": string }; Returns: undefined
                           },
"share_achievement_to_social":
{ Args: { "body"?: string,"target": string,"visibility"?: string }; Returns: string
                           },
"share_award_to_social":
{ Args: { "body"?: string,"target": string,"visibility"?: string }; Returns: string
                           },
"share_season_to_social":
{ Args: { "awards"?: (string)[],"body"?: string,"of_squad"?: boolean,"season": string,"show"?: (string)[],"visibility"?: string }; Returns: string
                           },
"share_workout_to_social":
{ Args: { "body"?: string,"include_distance"?: boolean,"target": string,"visibility"?: string }; Returns: string
                           },
"share_workout_to_squad":
{ Args: { "body"?: string,"target": string }; Returns: {
              "body": string | null,
"created_at": string,
"deleted_at": string | null,
"deleted_by": string | null,
"id": string,
"kind": string,
"photo_height": number | null,
"photo_path": string | null,
"photo_width": number | null,
"squad_id": string,
"user_id": string,
"workout": Json | null,
"workout_session_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "squad_messages"
        isOneToOne: true
        isSetofReturn: false
      } },
"shared_sets":
{ Args: { "target": string }; Returns: Json
                           },
"social_blocked":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"social_can_see":
{ Args: { "p": Omit<Database["public"]['Tables']["social_posts"]['Row'], Database["public"]['Tables']["social_posts"]['ComputedFields']>,"viewer": string }; Returns: boolean
                           },
"social_can_see_media":
{ Args: { "path": string }; Returns: boolean
                           },
"social_comments_for":
{ Args: { "target": string }; Returns: {
              "author_avatar": string,"author_id": string,"author_name": string,"body": string,"can_delete": boolean,"created_at": string,"id": string,"mine": boolean
            }[]
                           },
"social_follow_list":
{ Args: { "target": string,"which": string }; Returns: {
              "avatar_path": string,"city": string,"i_follow": boolean,"id": string,"kind": string,"name": string
            }[]
                           },
"social_list":
{ Args: { "before_at"?: string,"before_id"?: string,"max_rows"?: number,"page_offset"?: number,"scope": string,"target"?: string }; Returns: {
              "author_avatar": string,"author_city": string,"author_id": string,"author_name": string,"body": string,"card": Json,"comment_count": number,"created_at": string,"following_author": boolean,"hidden": boolean,"id": string,"kind": string,"like_count": number,"liked_by_me": boolean,"media_height": number,"media_path": string,"media_seconds": number,"media_width": number,"mine": boolean,"poster_path": string,"visibility": string
            }[]
                           },
"social_media_ok":
{ Args: { "expected_ext": string,"path": string,"uid": string }; Returns: boolean
                           },
"social_post_checks":
{ Args: { "body": string,"uid": string,"visibility": string }; Returns: string
                           },
"social_profile":
{ Args: { "target": string }; Returns: {
              "avatar_path": string,"city": string,"display_name": string,"followers": number,"following": number,"i_blocked": boolean,"i_follow": boolean,"id": string,"is_me": boolean,"joined_at": string,"posts": number,"season_points": number,"squad_id": string,"squad_name": string
            }[]
                           },
"social_rate_limit":
{ Args: { "uid": string,"what": string }; Returns: undefined
                           },
"social_squad":
{ Args: { "target": string }; Returns: {
              "city": string,"description": string,"followers": number,"i_follow": boolean,"id": string,"is_mine": boolean,"members": number,"name": string,"season_points": number
            }[]
                           },
"squad_activity":
{ Args: { "days"?: number,"max_rows"?: number }; Returns: {
              "active_minutes": number,"activity": string,"activity_name": string,"display_name": string,"ended_at": string,"is_me": boolean,"local_date": string,"points": number,"session_id": string,"status": string,"user_id": string
            }[]
                           },
"squad_at":
{ Args: { "at": string,"target_user": string }; Returns: string
                           },
"squad_city_for":
{ Args: { "season": number,"target": string }; Returns: number
                           },
"squad_city_on":
{ Args: { "on_date": string,"target": string }; Returns: number
                           },
"squad_join_request_details":
{ Args: { "target_squad": string }; Returns: {
              "city": string,"country": string,"display_name": string,"member_since": string,"note": string,"request_id": string,"requested_at": string,"season": number,"season_id": string,"season_name": string,"season_points": number,"season_workouts": number,"user_id": string
            }[]
                           },
"squad_name_available":
{ Args: { "squad_name": string }; Returns: boolean
                           },
"squad_name_key":
{ Args: { "n": string }; Returns: string
                           },
"squad_photos":
{ Args: { "ids": (string)[] }; Returns: {
              "photo_path": string,"squad_id": string
            }[]
                           },
"squad_season_recap":
{ Args: { "period"?: string }; Returns: {
              "active_members": number,"active_minutes": number,"by_week": (number)[],"city": string,"city_rank": number,"city_ranked": number,"country": string,"country_rank": number,"country_ranked": number,"members": number,"period_id": string,"period_name": string,"points": number,"squad_id": string,"squad_name": string,"status": string,"titles": (string)[],"workouts": number
            }[]
                           },
"squad_standings":
{ Args: { "max_rows"?: number,"scope"?: string,"season": number }; Returns: {
              "city": string,"country": string,"is_mine": boolean,"is_ranked": boolean,"members": number,"name": string,"points": number,"rank": number,"squad_id": string
            }[]
                           },
"squad_switch_wait":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"squad_week_goals":
{ Args: Record<PropertyKey, never>; Returns: {
              "days_this_week": number,"display_name": string,"is_me": boolean,"user_id": string,"week_start": string,"weekly_goal": number
            }[]
                           },
"start_workout":
{ Args: { "activity": string,"client_session_id": string,"client_started_at"?: string,"device_id"?: string,"variant"?: string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } },
"toggle_social_like":
{ Args: { "target": string }; Returns: boolean
                           },
"toggle_squad_reaction":
{ Args: { "reaction": string,"target": string }; Returns: boolean
                           },
"transfer_captaincy":
{ Args: { "new_captain": string }; Returns: undefined
                           },
"unblock_user":
{ Args: { "target": string }; Returns: undefined
                           },
"unfollow_squad":
{ Args: { "target": string }; Returns: undefined
                           },
"unfollow_user":
{ Args: { "target": string }; Returns: undefined
                           },
"unregister_push_token":
{ Args: { "token": string }; Returns: undefined
                           },
"update_strength_set":
{ Args: { "duration_s"?: number,"exercise": string,"reps": number,"session_id": string,"set_id": string,"weight_kg"?: number }; Returns: {
              "after_finish": boolean,
"client_at": string | null,
"client_set_id": string,
"deleted_at": string | null,
"duration_s": number | null,
"effective_at": string,
"exercise": string,
"id": string,
"offline": boolean,
"reps": number | null,
"server_at": string,
"session_id": string,
"weight_kg": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "strength_sets"
        isOneToOne: true
        isSetofReturn: false
      } },
"workout_active_intervals":
{ Args: { "target": string }; Returns: {
              "from_at": string,"to_at": string
            }[]
                           },
"workout_active_seconds":
{ Args: { "target": string,"until"?: string }; Returns: number
                           },
"workout_clamp":
{ Args: { "client_at": string,"lower_bound": string }; Returns: Record<string, unknown>
                           },
"workout_for_tracking":
{ Args: { "target": string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } },
"workout_max_open":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"workout_scoring_facts":
{ Args: { "cfg": Json,"target": string }; Returns: Json
                           },
"workout_scoring_facts_base":
{ Args: { "cfg": Json,"target": string }; Returns: Json
                           },
"workout_transition":
{ Args: { "client_at": string,"client_event_id": string,"device_id": string,"expected_version": number,"kind": string,"session_id": string }; Returns: {
              "active_seconds": number | null,
"activity": string,
"activity_name": string | null,
"client_session_id": string,
"created_at": string,
"device_id": string | null,
"ended_at": string | null,
"home_timezone": string,
"id": string,
"local_date": string,
"origin": string,
"source_activity": string | null,
"squad_id": string | null,
"started_at": string,
"started_offline": boolean,
"state": string,
"user_id": string,
"version": number
            }
                          SetofOptions: {
        from: "*"
        to: "workout_sessions"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
