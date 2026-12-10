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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          created_at: string
          email_notifications: boolean
          favorite_categories: string[]
          full_name: string
          id: string
          role: "customer" | "admin"
          skin_type: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email_notifications?: boolean
          favorite_categories?: string[]
          full_name?: string
          id: string
          role?: "customer" | "admin"
          skin_type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email_notifications?: boolean
          favorite_categories?: string[]
          full_name?: string
          id?: string
          role?: "customer" | "admin"
          skin_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      product_reviews: {
        Row: {
          id: string
          product_slug: string
          user_id: string
          author_name: string
          rating: number
          body: string
          status: "pending" | "approved" | "rejected"
          created_at: string
          moderated_at: string | null
        }
        Insert: {
          id?: string
          product_slug: string
          user_id: string
          author_name: string
          rating: number
          body: string
          status?: "pending" | "approved" | "rejected"
          created_at?: string
          moderated_at?: string | null
        }
        Update: {
          status?: "pending" | "approved" | "rejected"
          moderated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_slug_fkey"
            columns: ["product_slug"]
            isOneToOne: false
            referencedRelation: "catalog_products"
            referencedColumns: ["slug"]
          }
        ]
      }
      orders: {
        Row: { id: string; order_number: number; user_id: string; request_id: string; request_payload: Json; customer: Json; items: Json; subtotal: number; currency: string; payment_method: string; status: string; created_at: string }
        Insert: never
        Update: { status?: string }
        Relationships: []
      }
      catalog_products: {
        Row: {
          image_gallery: Json
          care_details: Json | null
          price_needs_review: boolean
          source_price_usd: number | null
          product_type: string | null
          brand: string | null
          image_source_url: string | null
          image_kind: string | null
          slug: string
          name_tm: string
          name_ru: string
          name_en: string
          description_tm: string
          description_ru: string
          description_en: string
          category: "skincare" | "makeup" | "sets"
          price: number
          original_price: number | null
          badge: "sale" | "sold-out" | null
          availability_tm: string | null
          availability_ru: string | null
          availability_en: string | null
          sort_order: number
          image_key: string
          created_at: string
          updated_at: string
        }
        Insert: {
          image_gallery?: Json
          care_details?: Json | null
          price_needs_review?: boolean
          source_price_usd?: number | null
          product_type?: string | null
          brand?: string | null
          image_source_url?: string | null
          image_kind?: string | null
          slug: string
          name_tm: string
          name_ru: string
          name_en: string
          description_tm: string
          description_ru: string
          description_en: string
          category: "skincare" | "makeup" | "sets"
          price: number
          original_price?: number | null
          badge?: "sale" | "sold-out" | null
          availability_tm?: string | null
          availability_ru?: string | null
          availability_en?: string | null
          sort_order?: number
          image_key: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          image_gallery?: Json
          care_details?: Json | null
          price_needs_review?: boolean
          source_price_usd?: number | null
          product_type?: string | null
          brand?: string | null
          image_source_url?: string | null
          image_kind?: string | null
          slug?: string
          name_tm?: string
          name_ru?: string
          name_en?: string
          description_tm?: string
          description_ru?: string
          description_en?: string
          category?: "skincare" | "makeup" | "sets"
          price?: number
          original_price?: number | null
          badge?: "sale" | "sold-out" | null
          availability_tm?: string | null
          availability_ru?: string | null
          availability_en?: string | null
          sort_order?: number
          image_key?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      place_order: {
        Args: { p_request_id: string; p_customer: Json; p_items: Json; p_expected_total: number }
        Returns: Json
      }
      catalog_suggestions: {
        Args: { skin: string; concern: string; note: string; lang: string }
        Returns: { summary: string; recommendations: { slug: string; reason: string }[] }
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
