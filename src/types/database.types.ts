// Auto-generated from db_cluster-21-05-2026_12-45-26_backup.gz
// Format matches `supabase gen types typescript` output.
// Regenerate from live DB with:
//   npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.types.ts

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
      account_types: {
        Row: {
          id: string
          user_id: string
          name: string
          is_system: boolean | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          is_system?: boolean | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          is_system?: boolean | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      accounts: {
        Row: {
          id: string
          user_id: string
          name: string
          type: string
          type_id: string | null
          phone: string | null
          balance_iqd: number | null
          balance_usd: number | null
          is_favorite: boolean | null
          is_system: boolean | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          type: string
          type_id?: string | null
          phone?: string | null
          balance_iqd?: number | null
          balance_usd?: number | null
          is_favorite?: boolean | null
          is_system?: boolean | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          type?: string
          type_id?: string | null
          phone?: string | null
          balance_iqd?: number | null
          balance_usd?: number | null
          is_favorite?: boolean | null
          is_system?: boolean | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      admin: {
        Row: {
          id: number
          created_at: string
          admin_email: string | null
          updated_at: string | null
        }
        Insert: {
          id: number
          created_at?: string
          admin_email?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          admin_email?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      age_track_weights: {
        Row: {
          track_id: string
          age_bracket: string
          min_months: number | null
          max_months: number | null
          weight: number | null
          updated_at: string | null
        }
        Insert: {
          track_id: string
          age_bracket: string
          min_months?: number | null
          max_months?: number | null
          weight?: number | null
          updated_at?: string | null
        }
        Update: {
          track_id?: string
          age_bracket?: string
          min_months?: number | null
          max_months?: number | null
          weight?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      answers_legacy: {
        Row: {
          created_at: string
          answer_text: string | null
          is_correct: boolean | null
          response: string | null
          id: string
          question_id: string | null
          score: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          answer_text?: string | null
          is_correct?: boolean | null
          response?: string | null
          id?: string
          question_id?: string | null
          score?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          answer_text?: string | null
          is_correct?: boolean | null
          response?: string | null
          id?: string
          question_id?: string | null
          score?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      articles: {
        Row: {
          id: string
          created_at: string
          author_name: string | null
          title: string | null
          image_url: string | null
          image_blurhash: string | null
          subtitle: string | null
          content: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          author_name?: string | null
          title?: string | null
          image_url?: string | null
          image_blurhash?: string | null
          subtitle?: string | null
          content?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          author_name?: string | null
          title?: string | null
          image_url?: string | null
          image_blurhash?: string | null
          subtitle?: string | null
          content?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      chat: {
        Row: {
          id: string
          created_at: string
          last_message_id: string | null
          a_last_seen_message_id: string | null
          b_last_seen_message_id: string | null
          updated_at: string | null
          Typing_id: string | null
          user_a_id: string
          user_b_id: string
        }
        Insert: {
          id?: string
          created_at?: string
          last_message_id?: string | null
          a_last_seen_message_id?: string | null
          b_last_seen_message_id?: string | null
          updated_at?: string | null
          Typing_id?: string | null
          user_a_id: string
          user_b_id: string
        }
        Update: {
          id?: string
          created_at?: string
          last_message_id?: string | null
          a_last_seen_message_id?: string | null
          b_last_seen_message_id?: string | null
          updated_at?: string | null
          Typing_id?: string | null
          user_a_id?: string
          user_b_id?: string
        }
        Relationships: []
      }
      children: {
        Row: {
          created_at: string
          id: string
          parent_id: string | null
          nickname: string | null
          birth_month: number | null
          birth_year: number | null
          gender: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          parent_id?: string | null
          nickname?: string | null
          birth_month?: number | null
          birth_year?: number | null
          gender?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          parent_id?: string | null
          nickname?: string | null
          birth_month?: number | null
          birth_year?: number | null
          gender?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      comments: {
        Row: {
          created_at: string
          created_by: string | null
          post_id: string | null
          comment: string | null
          group_id: string | null
          id: string
          deleted: boolean
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          post_id?: string | null
          comment?: string | null
          group_id?: string | null
          id?: string
          deleted?: boolean
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          post_id?: string | null
          comment?: string | null
          group_id?: string | null
          id?: string
          deleted?: boolean
          updated_at?: string | null
        }
        Relationships: []
      }
      completed_items: {
        Row: {
          id: number
          created_at: string
          user_id: string
          item_type: string | null
          item_id: string | null
          item_name: string
          with_quiz: boolean
          lesson_id: string | null
          questionnaire_id: string | null
          score: number
          task_image: string | null
          abbreviated_title: string | null
          item_description: string
          updated_at: string | null
        }
        Insert: {
          id: number
          created_at?: string
          user_id: string
          item_type?: string | null
          item_id?: string | null
          item_name?: string
          with_quiz?: boolean
          lesson_id?: string | null
          questionnaire_id?: string | null
          score?: number
          task_image?: string | null
          abbreviated_title?: string | null
          item_description?: string
          updated_at?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          user_id?: string
          item_type?: string | null
          item_id?: string | null
          item_name?: string
          with_quiz?: boolean
          lesson_id?: string | null
          questionnaire_id?: string | null
          score?: number
          task_image?: string | null
          abbreviated_title?: string | null
          item_description?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      consts: {
        Row: {
          weight_factor: number | null
          mlp_limit: number | null
          daily_limit: number | null
          id: number
          moosi_to_add: number
          monthly_fee: number
          yearly_fee: number
          free_trial_days: number
          updated_at: string | null
        }
        Insert: {
          weight_factor?: number | null
          mlp_limit?: number | null
          daily_limit?: number | null
          id?: number
          moosi_to_add: number
          monthly_fee?: number
          yearly_fee?: number
          free_trial_days?: number
          updated_at?: string | null
        }
        Update: {
          weight_factor?: number | null
          mlp_limit?: number | null
          daily_limit?: number | null
          id?: number
          moosi_to_add?: number
          monthly_fee?: number
          yearly_fee?: number
          free_trial_days?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      continue_streak: {
        Row: {
          id: string
          created_at: string
          template_text: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          template_text?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          template_text?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      faqs: {
        Row: {
          created_at: string
          question: string | null
          answer: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          question?: string | null
          answer?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          question?: string | null
          answer?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      free_trial: {
        Row: {
          user_email: string
          created_at: string
          day_duration: number
          start_day: string
          end_day: string
          updated_at: string | null
        }
        Insert: {
          user_email: string
          created_at?: string
          day_duration: number
          start_day: string
          end_day: string
          updated_at?: string | null
        }
        Update: {
          user_email?: string
          created_at?: string
          day_duration?: number
          start_day?: string
          end_day?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      friends: {
        Row: {
          created_at: string
          user_a: string
          user_b: string
          is_accepted: boolean
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          user_a: string
          user_b: string
          is_accepted?: boolean
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          user_a?: string
          user_b?: string
          is_accepted?: boolean
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      group_chat: {
        Row: {
          id: string
          created_at: string
          updated_at: string | null
          creator_id: string
          users_ids: string[] | null
          last_message_id: string | null
          group_name: string | null
          Typing_id: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string | null
          creator_id: string
          users_ids?: string[] | null
          last_message_id?: string | null
          group_name?: string | null
          Typing_id?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string | null
          creator_id?: string
          users_ids?: string[] | null
          last_message_id?: string | null
          group_name?: string | null
          Typing_id?: string | null
        }
        Relationships: []
      }
      group_chat_user_last_seen: {
        Row: {
          chat_id: string | null
          user_id: string | null
          last_seen_message_id: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          chat_id?: string | null
          user_id?: string | null
          last_seen_message_id?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          chat_id?: string | null
          user_id?: string | null
          last_seen_message_id?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      group_member: {
        Row: {
          id: number
          created_at: string
          user_id: string
          group_id: string
          role: string
          updated_at: string | null
        }
        Insert: {
          id: number
          created_at?: string
          user_id: string
          group_id: string
          role: string
          updated_at?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          user_id?: string
          group_id?: string
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      group_message: {
        Row: {
          created_at: string
          group_chat_id: string | null
          sender_id: string | null
          type: string | null
          text: string | null
          media_link: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          group_chat_id?: string | null
          sender_id?: string | null
          type?: string | null
          text?: string | null
          media_link?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          group_chat_id?: string | null
          sender_id?: string | null
          type?: string | null
          text?: string | null
          media_link?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      groups_data: {
        Row: {
          created_at: string
          image_url: string | null
          group_name: string | null
          description: string | null
          created_by: string | null
          admin_id: string | null
          image_blur_hash: string | null
          is_suggested: boolean | null
          id: string
          children_count: number | null
          marital_status: string[] | null
          gender: string[] | null
          allow_all: boolean | null
          birth_month: number | null
          birth_year: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          image_url?: string | null
          group_name?: string | null
          description?: string | null
          created_by?: string | null
          admin_id?: string | null
          image_blur_hash?: string | null
          is_suggested?: boolean | null
          id?: string
          children_count?: number | null
          marital_status?: string[] | null
          gender?: string[] | null
          allow_all?: boolean | null
          birth_month?: number | null
          birth_year?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          image_url?: string | null
          group_name?: string | null
          description?: string | null
          created_by?: string | null
          admin_id?: string | null
          image_blur_hash?: string | null
          is_suggested?: boolean | null
          id?: string
          children_count?: number | null
          marital_status?: string[] | null
          gender?: string[] | null
          allow_all?: boolean | null
          birth_month?: number | null
          birth_year?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      image_assets: {
        Row: {
          id: string
          bucket: string
          path: string
          name: string
          created_at: string
          updated_at: string
          url: string | null
          prompt: string | null
        }
        Insert: {
          id?: string
          bucket: string
          path: string
          name: string
          created_at?: string
          updated_at?: string
          url?: string | null
          prompt?: string | null
        }
        Update: {
          id?: string
          bucket?: string
          path?: string
          name?: string
          created_at?: string
          updated_at?: string
          url?: string | null
          prompt?: string | null
        }
        Relationships: []
      }
      invitees: {
        Row: {
          id: string
          created_at: string
          invited_by: string | null
          email: string | null
          role: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          invited_by?: string | null
          email?: string | null
          role?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          invited_by?: string | null
          email?: string | null
          role?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tag_item_map: {
        Row: {
          created_at: string
          item_type: string | null
          priority: number | null
          id: string
          item_id: string | null
          tag_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          item_type?: string | null
          priority?: number | null
          id?: string
          item_id?: string | null
          tag_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          item_type?: string | null
          priority?: number | null
          id?: string
          item_id?: string | null
          tag_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          tag_name: string | null
          tag_description: string | null
          last_updated: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          tag_name?: string | null
          tag_description?: string | null
          last_updated?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          tag_name?: string | null
          tag_description?: string | null
          last_updated?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      lessons: {
        Row: {
          created_at: string
          lesson_name: string | null
          description: string | null
          image_url: string | null
          time: number | null
          article: string | null
          min_child_age: number | null
          max_child_age: number | null
          min_questionnaire_score_range: number | null
          max_questionnaire_score_range: number | null
          is_published: boolean | null
          id: string
          priority: number | null
          track_id: string | null
          segment_status: string | null
          status: string | null
          with_quiz: boolean
          task_image: string | null
          abbreviated_title: string
          quiz_onboarding_text: string
          quiz_onboarding_image: string
          updated_at: string | null
          updated_by: string | null
          created_by: string | null
          published_by: string | null
        }
        Insert: {
          created_at?: string
          lesson_name?: string | null
          description?: string | null
          image_url?: string | null
          time?: number | null
          article?: string | null
          min_child_age?: number | null
          max_child_age?: number | null
          min_questionnaire_score_range?: number | null
          max_questionnaire_score_range?: number | null
          is_published?: boolean | null
          id?: string
          priority?: number | null
          track_id?: string | null
          segment_status?: string | null
          status?: string | null
          with_quiz?: boolean
          task_image?: string | null
          abbreviated_title?: string
          quiz_onboarding_text?: string
          quiz_onboarding_image?: string
          updated_at?: string | null
          updated_by?: string | null
          created_by?: string | null
          published_by?: string | null
        }
        Update: {
          created_at?: string
          lesson_name?: string | null
          description?: string | null
          image_url?: string | null
          time?: number | null
          article?: string | null
          min_child_age?: number | null
          max_child_age?: number | null
          min_questionnaire_score_range?: number | null
          max_questionnaire_score_range?: number | null
          is_published?: boolean | null
          id?: string
          priority?: number | null
          track_id?: string | null
          segment_status?: string | null
          status?: string | null
          with_quiz?: boolean
          task_image?: string | null
          abbreviated_title?: string
          quiz_onboarding_text?: string
          quiz_onboarding_image?: string
          updated_at?: string | null
          updated_by?: string | null
          created_by?: string | null
          published_by?: string | null
        }
        Relationships: []
      }
      questions_legacy: {
        Row: {
          id: string
          created_at: string
          question_text: string | null
          type: string | null
          image_url: string | null
          item_id: string | null
          item_type: string | null
          segment_id: string | null
          lesson_id: string | null
          question_explanation: string | null
          answer_status: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          question_text?: string | null
          type?: string | null
          image_url?: string | null
          item_id?: string | null
          item_type?: string | null
          segment_id?: string | null
          lesson_id?: string | null
          question_explanation?: string | null
          answer_status?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          question_text?: string | null
          type?: string | null
          image_url?: string | null
          item_id?: string | null
          item_type?: string | null
          segment_id?: string | null
          lesson_id?: string | null
          question_explanation?: string | null
          answer_status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      segments: {
        Row: {
          created_at: string
          segment_name: string | null
          description: string | null
          video_url: string | null
          question_id: number | null
          ref_link: string | null
          title: string | null
          image_url: string | null
          content: string | null
          anchor_text: string | null
          id: string
          lesson_id: string | null
          seg_status: string | null
          segment_order: number | null
          takeaway: string | null
          chatgpt_image_prompt: string | null
          image_prompt: string | null
          updated_at: string | null
          approved_by: string | null
          tone: string | null
          full_prompt: string | null
          edited: boolean | null
          created_by: string | null
        }
        Insert: {
          created_at?: string
          segment_name?: string | null
          description?: string | null
          video_url?: string | null
          question_id?: number | null
          ref_link?: string | null
          title?: string | null
          image_url?: string | null
          content?: string | null
          anchor_text?: string | null
          id?: string
          lesson_id?: string | null
          seg_status?: string | null
          segment_order?: number | null
          takeaway?: string | null
          chatgpt_image_prompt?: string | null
          image_prompt?: string | null
          updated_at?: string | null
          approved_by?: string | null
          tone?: string | null
          full_prompt?: string | null
          edited?: boolean | null
          created_by?: string | null
        }
        Update: {
          created_at?: string
          segment_name?: string | null
          description?: string | null
          video_url?: string | null
          question_id?: number | null
          ref_link?: string | null
          title?: string | null
          image_url?: string | null
          content?: string | null
          anchor_text?: string | null
          id?: string
          lesson_id?: string | null
          seg_status?: string | null
          segment_order?: number | null
          takeaway?: string | null
          chatgpt_image_prompt?: string | null
          image_prompt?: string | null
          updated_at?: string | null
          approved_by?: string | null
          tone?: string | null
          full_prompt?: string | null
          edited?: boolean | null
          created_by?: string | null
        }
        Relationships: []
      }
      lesson_tags: {
        Row: {
          id: string
          created_at: string
          tag_id: string | null
          lesson_id: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          tag_id?: string | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          tag_id?: string | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tracks: {
        Row: {
          created_at: string
          track_name: string | null
          track_type: string | null
          promote_higher: boolean
          description: string | null
          financial_status: string[] | null
          co_parenting_status: string[] | null
          last_updated: string | null
          user_gender: string[] | null
          id: string
          priority: number | null
          order: number | null
          weight: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          track_name?: string | null
          track_type?: string | null
          promote_higher?: boolean
          description?: string | null
          financial_status?: string[] | null
          co_parenting_status?: string[] | null
          last_updated?: string | null
          user_gender?: string[] | null
          id?: string
          priority?: number | null
          order?: number | null
          weight?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          track_name?: string | null
          track_type?: string | null
          promote_higher?: boolean
          description?: string | null
          financial_status?: string[] | null
          co_parenting_status?: string[] | null
          last_updated?: string | null
          user_gender?: string[] | null
          id?: string
          priority?: number | null
          order?: number | null
          weight?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      message: {
        Row: {
          created_at: string
          chat_id: string | null
          sender_id: string | null
          type: string | null
          text: string | null
          media_link: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          chat_id?: string | null
          sender_id?: string | null
          type?: string | null
          text?: string | null
          media_link?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          chat_id?: string | null
          sender_id?: string | null
          type?: string | null
          text?: string | null
          media_link?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      questionnaire: {
        Row: {
          created_at: string
          questionnaire_name: string | null
          is_score_based: boolean | null
          id: string
          priority: number | null
          track_id: string
          description: string | null
          is_published: boolean | null
          with_quiz: boolean | null
          task_image: string | null
          onboarding_text: string
          onboarding_image: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          questionnaire_name?: string | null
          is_score_based?: boolean | null
          id?: string
          priority?: number | null
          track_id: string
          description?: string | null
          is_published?: boolean | null
          with_quiz?: boolean | null
          task_image?: string | null
          onboarding_text?: string
          onboarding_image?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          questionnaire_name?: string | null
          is_score_based?: boolean | null
          id?: string
          priority?: number | null
          track_id?: string
          description?: string | null
          is_published?: boolean | null
          with_quiz?: boolean | null
          task_image?: string | null
          onboarding_text?: string
          onboarding_image?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      new_user_tracks: {
        Row: {
          id: string
          created_at: string
          track_id: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          track_id: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          track_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          id: number
          user_id: string | null
          status: string | null
          message_body: string | null
          fcm_token: string | null
          timestamp: string | null
          response_json: Json | null
          updated_at: string | null
        }
        Insert: {
          id: number
          user_id?: string | null
          status?: string | null
          message_body?: string | null
          fcm_token?: string | null
          timestamp?: string | null
          response_json?: Json | null
          updated_at?: string | null
        }
        Update: {
          id?: number
          user_id?: string | null
          status?: string | null
          message_body?: string | null
          fcm_token?: string | null
          timestamp?: string | null
          response_json?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          created_at: string
          type: string | null
          title: string | null
          body: string | null
          user_id: string | null
          is_saw: boolean | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          type?: string | null
          title?: string | null
          body?: string | null
          user_id?: string | null
          is_saw?: boolean | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          type?: string | null
          title?: string | null
          body?: string | null
          user_id?: string | null
          is_saw?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      onboarding_photos: {
        Row: {
          id: number
          created_at: string
          link: string
          updated_at: string | null
        }
        Insert: {
          id: number
          created_at?: string
          link: string
          updated_at?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          link?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      payment_history: {
        Row: {
          id: string
          user_id: string
          plan_id: string
          amount: number
          currency: string
          payment_method: string | null
          status: string | null
          payment_reference: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          plan_id: string
          amount: number
          currency: string
          payment_method?: string | null
          status?: string | null
          payment_reference?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          plan_id?: string
          amount?: number
          currency?: string
          payment_method?: string | null
          status?: string | null
          payment_reference?: string | null
          created_at?: string | null
        }
        Relationships: []
      }
      posts: {
        Row: {
          created_at: string
          created_by: string | null
          image_url: string[] | null
          likes: string[] | null
          post_text: string | null
          image_blur_hash: string[] | null
          is_feed: boolean | null
          group_id: string | null
          id: string
          deleted: boolean
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          image_url?: string[] | null
          likes?: string[] | null
          post_text?: string | null
          image_blur_hash?: string[] | null
          is_feed?: boolean | null
          group_id?: string | null
          id?: string
          deleted?: boolean
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          image_url?: string[] | null
          likes?: string[] | null
          post_text?: string | null
          image_blur_hash?: string[] | null
          is_feed?: boolean | null
          group_id?: string | null
          id?: string
          deleted?: boolean
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          company_name: string
          username: string
          phone: string
          default_currency: string | null
          subscription_status: Database["public"]["Enums"]["subscription_status"] | null
          subscription_end_date: string | null
          avatar_url: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          company_name: string
          username: string
          phone: string
          default_currency?: string | null
          subscription_status?: Database["public"]["Enums"]["subscription_status"] | null
          subscription_end_date?: string | null
          avatar_url?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          company_name?: string
          username?: string
          phone?: string
          default_currency?: string | null
          subscription_status?: Database["public"]["Enums"]["subscription_status"] | null
          subscription_end_date?: string | null
          avatar_url?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      prompts: {
        Row: {
          id: string
          created_at: string
          prompt: string | null
          prompt_type: string | null
          updated_at: string | null
          tone: string | null
          default: boolean | null
        }
        Insert: {
          id?: string
          created_at?: string
          prompt?: string | null
          prompt_type?: string | null
          updated_at?: string | null
          tone?: string | null
          default?: boolean | null
        }
        Update: {
          id?: string
          created_at?: string
          prompt?: string | null
          prompt_type?: string | null
          updated_at?: string | null
          tone?: string | null
          default?: boolean | null
        }
        Relationships: []
      }
      questionnaire_answers: {
        Row: {
          created_at: string
          answer_text: string | null
          response: string | null
          id: string
          question_id: string | null
          score: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          answer_text?: string | null
          response?: string | null
          id?: string
          question_id?: string | null
          score?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          answer_text?: string | null
          response?: string | null
          id?: string
          question_id?: string | null
          score?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      questionnaire_questions: {
        Row: {
          question_id: string
          created_at: string
          question_text: string | null
          type: string | null
          image_url: string | null
          questionnaire_id: string | null
          answer_status: string | null
          updated_at: string | null
        }
        Insert: {
          question_id?: string
          created_at?: string
          question_text?: string | null
          type?: string | null
          image_url?: string | null
          questionnaire_id?: string | null
          answer_status?: string | null
          updated_at?: string | null
        }
        Update: {
          question_id?: string
          created_at?: string
          question_text?: string | null
          type?: string | null
          image_url?: string | null
          questionnaire_id?: string | null
          answer_status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      questionnaire_response: {
        Row: {
          created_at: string
          score_min_range: number | null
          score_max_range: number | null
          response: string | null
          id: string
          track_id: string | null
          questionnaire_id: string | null
          add: boolean
          tag_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          score_min_range?: number | null
          score_max_range?: number | null
          response?: string | null
          id?: string
          track_id?: string | null
          questionnaire_id?: string | null
          add?: boolean
          tag_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          score_min_range?: number | null
          score_max_range?: number | null
          response?: string | null
          id?: string
          track_id?: string | null
          questionnaire_id?: string | null
          add?: boolean
          tag_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      questionnaire_user_answers: {
        Row: {
          id: string
          user_id: string
          questionnaire_id: string
          question_id: string
          answer_id: string
          score: number | null
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          questionnaire_id: string
          question_id: string
          answer_id: string
          score?: number | null
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          questionnaire_id?: string
          question_id?: string
          answer_id?: string
          score?: number | null
          created_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_answers: {
        Row: {
          created_at: string
          answer_text: string | null
          is_correct: boolean | null
          response: string | null
          id: string
          question_id: string | null
          score: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          answer_text?: string | null
          is_correct?: boolean | null
          response?: string | null
          id?: string
          question_id?: string | null
          score?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          answer_text?: string | null
          is_correct?: boolean | null
          response?: string | null
          id?: string
          question_id?: string | null
          score?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          question_id: string
          created_at: string
          question_text: string | null
          type: string
          image_url: string | null
          lesson_id: string | null
          question_explanation: string | null
          answer_status: string | null
          segment_id: string | null
          updated_at: string | null
        }
        Insert: {
          question_id?: string
          created_at?: string
          question_text?: string | null
          type?: string
          image_url?: string | null
          lesson_id?: string | null
          question_explanation?: string | null
          answer_status?: string | null
          segment_id?: string | null
          updated_at?: string | null
        }
        Update: {
          question_id?: string
          created_at?: string
          question_text?: string | null
          type?: string
          image_url?: string | null
          lesson_id?: string | null
          question_explanation?: string | null
          answer_status?: string | null
          segment_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_response: {
        Row: {
          created_at: string
          score_min_range: number | null
          score_max_range: number | null
          response: string | null
          id: string
          track_id: string | null
          lesson_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          score_min_range?: number | null
          score_max_range?: number | null
          response?: string | null
          id?: string
          track_id?: string | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          score_min_range?: number | null
          score_max_range?: number | null
          response?: string | null
          id?: string
          track_id?: string | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_user_progress: {
        Row: {
          id: string
          created_at: string
          question_id: string | null
          answers_ids: string[] | null
          lesson_id: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          question_id?: string | null
          answers_ids?: string[] | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          question_id?: string | null
          answers_ids?: string[] | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      recurring_invoices: {
        Row: {
          id: string
          user_id: string
          title: string
          from_account_id: string
          to_account_id: string
          amount_iqd: number | null
          amount_usd: number | null
          renewal_day: number
          renewal_interval: number | null
          start_month: number
          direct_receive: boolean | null
          note: string | null
          is_active: boolean | null
          last_executed_at: string | null
          next_execution_at: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          from_account_id: string
          to_account_id: string
          amount_iqd?: number | null
          amount_usd?: number | null
          renewal_day: number
          renewal_interval?: number | null
          start_month: number
          direct_receive?: boolean | null
          note?: string | null
          is_active?: boolean | null
          last_executed_at?: string | null
          next_execution_at?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          from_account_id?: string
          to_account_id?: string
          amount_iqd?: number | null
          amount_usd?: number | null
          renewal_day?: number
          renewal_interval?: number | null
          start_month?: number
          direct_receive?: boolean | null
          note?: string | null
          is_active?: boolean | null
          last_executed_at?: string | null
          next_execution_at?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      replies: {
        Row: {
          created_at: string
          created_by: string | null
          post_id: string | null
          comment_id: string | null
          reply_text: string | null
          group_id: string | null
          id: string
          deleted: boolean
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          post_id?: string | null
          comment_id?: string | null
          reply_text?: string | null
          group_id?: string | null
          id?: string
          deleted?: boolean
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          post_id?: string | null
          comment_id?: string | null
          reply_text?: string | null
          group_id?: string | null
          id?: string
          deleted?: boolean
          updated_at?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          id: string
          created_at: string
          reported_by: string | null
          user_name: string | null
          type: string | null
          reason: string | null
          additional_details: string | null
          item_id: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          reported_by?: string | null
          user_name?: string | null
          type?: string | null
          reason?: string | null
          additional_details?: string | null
          item_id?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          reported_by?: string | null
          user_name?: string | null
          type?: string | null
          reason?: string | null
          additional_details?: string | null
          item_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      starred_items: {
        Row: {
          id: number
          created_at: string
          user: unknown | null
          item_id: string
          lesson_id: string | null
          questionnaire_id: string | null
          updated_at: string | null
        }
        Insert: {
          id: number
          created_at?: string
          user?: unknown | null
          item_id: string
          lesson_id?: string | null
          questionnaire_id?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          user?: unknown | null
          item_id?: string
          lesson_id?: string | null
          questionnaire_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      start_streak: {
        Row: {
          id: string
          created_at: string
          template_text: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          template_text?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          template_text?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      sub_segments: {
        Row: {
          created_at: string
          title: string | null
          content: string | null
          image: string | null
          id: string
          seg_id: string | null
          sequence: number | null
          image_prompt: string | null
        }
        Insert: {
          created_at?: string
          title?: string | null
          content?: string | null
          image?: string | null
          id?: string
          seg_id?: string | null
          sequence?: number | null
          image_prompt?: string | null
        }
        Update: {
          created_at?: string
          title?: string | null
          content?: string | null
          image?: string | null
          id?: string
          seg_id?: string | null
          sequence?: number | null
          image_prompt?: string | null
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          id: string
          name: string
          name_ar: string
          price_iqd: number
          price_usd: number
          duration_months: number
          description: string | null
          description_ar: string | null
          is_active: boolean | null
          created_at: string | null
        }
        Insert: {
          id?: string
          name: string
          name_ar: string
          price_iqd: number
          price_usd: number
          duration_months: number
          description?: string | null
          description_ar?: string | null
          is_active?: boolean | null
          created_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          name_ar?: string
          price_iqd?: number
          price_usd?: number
          duration_months?: number
          description?: string | null
          description_ar?: string | null
          is_active?: boolean | null
          created_at?: string | null
        }
        Relationships: []
      }
      user: {
        Row: {
          created_at: string
          display_name: string | null
          gender: string | null
          region: string | null
          parenting_status: string | null
          financials: string | null
          birth_month: number | null
          birth_year: number | null
          phone: string | null
          email: string | null
          image_url: string | null
          image_blur_hash: string | null
          id: string
          is_verified: boolean
          auth_provider: string | null
          moosies: number
          fcm_token: string | null
          allow_daily_reminders_notifications: boolean
          daily_reminder_time: string
          allow_daily_in_app_notifications: boolean
          allow_daily_push_notifications: boolean
          allow_connecting_in_app_notifications: boolean
          allow_connecting_push_notifications: boolean
          likes_in_app_notifications: boolean
          likes_push_notifications: boolean
          comments_in_app_notifications: boolean
          comments_push_notifications: boolean
          replies_in_app_notifications: boolean
          replies_push_notifications: boolean
          mentions_in_app_notifications: boolean
          mentions_push_notifications: boolean
          chats_in_app_notifications: boolean
          chats_push_notifications: boolean
          groups_in_app_notifications: boolean
          groups_push_notifications: boolean
          user_offset: number
          name: string | null
          birth_date: string
          role: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          gender?: string | null
          region?: string | null
          parenting_status?: string | null
          financials?: string | null
          birth_month?: number | null
          birth_year?: number | null
          phone?: string | null
          email?: string | null
          image_url?: string | null
          image_blur_hash?: string | null
          id: string
          is_verified?: boolean
          auth_provider?: string | null
          moosies?: number
          fcm_token?: string | null
          allow_daily_reminders_notifications?: boolean
          daily_reminder_time: string
          allow_daily_in_app_notifications?: boolean
          allow_daily_push_notifications?: boolean
          allow_connecting_in_app_notifications?: boolean
          allow_connecting_push_notifications?: boolean
          likes_in_app_notifications?: boolean
          likes_push_notifications?: boolean
          comments_in_app_notifications?: boolean
          comments_push_notifications?: boolean
          replies_in_app_notifications?: boolean
          replies_push_notifications?: boolean
          mentions_in_app_notifications?: boolean
          mentions_push_notifications?: boolean
          chats_in_app_notifications?: boolean
          chats_push_notifications?: boolean
          groups_in_app_notifications?: boolean
          groups_push_notifications?: boolean
          user_offset?: number
          name?: string | null
          birth_date?: string
          role?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          gender?: string | null
          region?: string | null
          parenting_status?: string | null
          financials?: string | null
          birth_month?: number | null
          birth_year?: number | null
          phone?: string | null
          email?: string | null
          image_url?: string | null
          image_blur_hash?: string | null
          id?: string
          is_verified?: boolean
          auth_provider?: string | null
          moosies?: number
          fcm_token?: string | null
          allow_daily_reminders_notifications?: boolean
          daily_reminder_time?: string
          allow_daily_in_app_notifications?: boolean
          allow_daily_push_notifications?: boolean
          allow_connecting_in_app_notifications?: boolean
          allow_connecting_push_notifications?: boolean
          likes_in_app_notifications?: boolean
          likes_push_notifications?: boolean
          comments_in_app_notifications?: boolean
          comments_push_notifications?: boolean
          replies_in_app_notifications?: boolean
          replies_push_notifications?: boolean
          mentions_in_app_notifications?: boolean
          mentions_push_notifications?: boolean
          chats_in_app_notifications?: boolean
          chats_push_notifications?: boolean
          groups_in_app_notifications?: boolean
          groups_push_notifications?: boolean
          user_offset?: number
          name?: string | null
          birth_date?: string
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      terms_of_service_and_privacy: {
        Row: {
          id: number
          privacy_last_update: string
          terms_last_update: string
          privacy_title: string | null
          terms_title: string | null
          privacy_content: string | null
          terms_content: string | null
          version: string
          updated_at: string | null
        }
        Insert: {
          id: number
          privacy_last_update?: string
          terms_last_update?: string
          privacy_title?: string | null
          terms_title?: string | null
          privacy_content?: string | null
          terms_content?: string | null
          version?: string
          updated_at?: string | null
        }
        Update: {
          id?: number
          privacy_last_update?: string
          terms_last_update?: string
          privacy_title?: string | null
          terms_title?: string | null
          privacy_content?: string | null
          terms_content?: string | null
          version?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      track_tag_map: {
        Row: {
          created_at: string
          id: string
          tag_id: string | null
          track_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          tag_id?: string | null
          track_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          tag_id?: string | null
          track_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          from_account_id: string
          to_account_id: string
          type: string
          amount_iqd: number | null
          amount_usd: number | null
          exchange_rate: number | null
          date: string
          note: string | null
          image_url: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          from_account_id: string
          to_account_id: string
          type: string
          amount_iqd?: number | null
          amount_usd?: number | null
          exchange_rate?: number | null
          date?: string
          note?: string | null
          image_url?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          from_account_id?: string
          to_account_id?: string
          type?: string
          amount_iqd?: number | null
          amount_usd?: number | null
          exchange_rate?: number | null
          date?: string
          note?: string | null
          image_url?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_configurations: {
        Row: {
          user_id: string
          daily_limit: number
          mlp_limit: number
          moosi_to_add: number
          monthly_fee: number
          yearly_fee: number
          free_trial_days: number
          updated_at: string | null
        }
        Insert: {
          user_id: string
          daily_limit: number
          mlp_limit: number
          moosi_to_add: number
          monthly_fee: number
          yearly_fee: number
          free_trial_days: number
          updated_at?: string | null
        }
        Update: {
          user_id?: string
          daily_limit?: number
          mlp_limit?: number
          moosi_to_add?: number
          monthly_fee?: number
          yearly_fee?: number
          free_trial_days?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      user_segement_track: {
        Row: {
          id: string
          created_at: string
          user_id: string | null
          segement_id: string | null
          is_complete: boolean | null
          lesson_id: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          user_id?: string | null
          segement_id?: string | null
          is_complete?: boolean | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string | null
          segement_id?: string | null
          is_complete?: boolean | null
          lesson_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_mlp_mods: {
        Row: {
          created_at: string
          id: string
          track_id: string | null
          action: string
          tag_id: string | null
          user_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          track_id?: string | null
          action: string
          tag_id?: string | null
          user_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          track_id?: string | null
          action?: string
          tag_id?: string | null
          user_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_lesson_progress: {
        Row: {
          created_at: string
          user_id: string | null
          is_completed: boolean | null
          id: string
          lesson_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          user_id?: string | null
          is_completed?: boolean | null
          id?: string
          lesson_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          user_id?: string | null
          is_completed?: boolean | null
          id?: string
          lesson_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_mlp: {
        Row: {
          user_id: string
          item_id: string
          item_type: string
          track_id: string
          position: number | null
          item_name: string
          item_description: string | null
          with_quiz: boolean
          created_at: string
          item_priority: number | null
          track_weight: number | null
          track_name: string | null
          track_priority: number | null
          updated_at: string | null
          task_image: string | null
          abbreviated_title: string | null
        }
        Insert: {
          user_id: string
          item_id: string
          item_type: string
          track_id: string
          position?: number | null
          item_name: string
          item_description?: string | null
          with_quiz: boolean
          created_at?: string
          item_priority?: number | null
          track_weight?: number | null
          track_name?: string | null
          track_priority?: number | null
          updated_at?: string | null
          task_image?: string | null
          abbreviated_title?: string | null
        }
        Update: {
          user_id?: string
          item_id?: string
          item_type?: string
          track_id?: string
          position?: number | null
          item_name?: string
          item_description?: string | null
          with_quiz?: boolean
          created_at?: string
          item_priority?: number | null
          track_weight?: number | null
          track_name?: string | null
          track_priority?: number | null
          updated_at?: string | null
          task_image?: string | null
          abbreviated_title?: string | null
        }
        Relationships: []
      }
      user_month_group: {
        Row: {
          id: number
          created_at: string
          month_index: number
          group_id: string
          updated_at: string | null
        }
        Insert: {
          id: number
          created_at?: string
          month_index: number
          group_id: string
          updated_at?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          month_index?: number
          group_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_questionnaire_progress: {
        Row: {
          created_at: string
          user_id: string
          score: number | null
          id: string
          questionnaire_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          user_id: string
          score?: number | null
          id?: string
          questionnaire_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          user_id?: string
          score?: number | null
          id?: string
          questionnaire_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          user_id: string
          fixed_rate_iqd: number | null
          fixed_rate_usd: number | null
          use_fixed_rate: boolean | null
          show_compact_view: boolean | null
          debtor_add_label: string | null
          creditor_receive_label: string | null
          debtor_print_label: string | null
          creditor_print_label: string | null
          updated_at: string | null
        }
        Insert: {
          user_id: string
          fixed_rate_iqd?: number | null
          fixed_rate_usd?: number | null
          use_fixed_rate?: boolean | null
          show_compact_view?: boolean | null
          debtor_add_label?: string | null
          creditor_receive_label?: string | null
          debtor_print_label?: string | null
          creditor_print_label?: string | null
          updated_at?: string | null
        }
        Update: {
          user_id?: string
          fixed_rate_iqd?: number | null
          fixed_rate_usd?: number | null
          use_fixed_rate?: boolean | null
          show_compact_view?: boolean | null
          debtor_add_label?: string | null
          creditor_receive_label?: string | null
          debtor_print_label?: string | null
          creditor_print_label?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_tag: {
        Row: {
          id: string
          user_id: string
          tag_id: string
          added_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          tag_id: string
          added_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          tag_id?: string
          added_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_tag_actions_MM_unused: {
        Row: {
          id: string
          user_id: string
          tag_id: string
          action_type: string
          source_type: string
          source_id: string | null
          reason: string | null
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          tag_id: string
          action_type: string
          source_type: string
          source_id?: string | null
          reason?: string | null
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          tag_id?: string
          action_type?: string
          source_type?: string
          source_id?: string | null
          reason?: string | null
          created_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_track_actions_MM_unsed: {
        Row: {
          id: string
          user_id: string
          track_id: string
          action_type: string
          source_type: string
          source_id: string | null
          reason: string | null
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          track_id: string
          action_type: string
          source_type: string
          source_id?: string | null
          reason?: string | null
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          track_id?: string
          action_type?: string
          source_type?: string
          source_id?: string | null
          reason?: string | null
          created_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_tracks: {
        Row: {
          id: string
          user_id: string
          track_id: string
          source: string | null
          active: boolean | null
          added_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          track_id: string
          source?: string | null
          active?: boolean | null
          added_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          track_id?: string
          source?: string | null
          active?: boolean | null
          added_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_track_weights: {
        Row: {
          created_at: string
          user_id: string | null
          weight: number | null
          id: string
          track_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          user_id?: string | null
          weight?: number | null
          id?: string
          track_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          user_id?: string | null
          weight?: number | null
          id?: string
          track_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      users_internal: {
        Row: {
          created_at: string
          user_id_auth: string | null
          role: string
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          user_id_auth?: string | null
          role: string
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          user_id_auth?: string | null
          role?: string
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      completed_items_streak: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      completed_items_with_tags: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      friends_with_user_ids: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      groups: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      item_tag_names: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      lesson_questions: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      lesson_segment_counts_with_track: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      lessons_with_track_name: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      mlp_item_pool: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      post_comments_count: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      questionnaire_response_with_track_tag: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      questionnaire_responses_tracks: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      questionnaire_user_score: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      questionnaire_with_track_name: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      starred_items_with_details: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      sub_segment_image_fallback: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      sub_segments_image_fallback: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      suggested_groups: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      track_priorities: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      unique_items_today_by_user: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_mlp_data: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_active_tracks: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_active_tracks_with_reason: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_feed_posts: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_groups: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_mlp_not_completed: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_mlp_not_completed_limited: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_segment_progress: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_track_details: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      user_track_matches: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      v_lesson_details: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      v_lesson_tag_details: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
      v_segment_details: {
        Row: { [key: string]: unknown }
        Relationships: []
      }
    }
    Functions: {
      [key: string]: {
        Args: Record<string, unknown>
        Returns: unknown
      }
    }
    Enums: {
      account_type: "cash_accounts" | "capital" | "expenses" | "customers" | "suppliers" | "due_invoices"
      role: "user" | "admin" | "super"
      subscription_status: "active" | "expired" | "cancelled" | "trial"
      transaction_type: "debt_given" | "debt_repayment" | "expense" | "income" | "transfer" | "currency_exchange"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[keyof Database]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] & PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends { Insert: infer I }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends { Update: infer U }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never
