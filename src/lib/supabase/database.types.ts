/**
 * Hand-written mirror of the schema in
 * `supabase/migrations/20260820120000_create_listings_and_listing_images.sql`.
 *
 * Normally this file would be generated with
 * `supabase gen types typescript --linked` once the project is linked via
 * the Supabase CLI. That hasn't happened yet in this environment (no CLI
 * link/project ref configured), so it's maintained by hand for now — keep it
 * in sync with the migration until a `gen types` step replaces it.
 */

export type Database = {
  public: {
    Tables: {
      listings: {
        Relationships: [];
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string;
          deal_type: "sale" | "rent" | "lease";
          land_type: "agricultural" | "farmland" | "plantation" | "orchard";
          state: string;
          district: string;
          village: string | null;
          locality: string | null;
          acreage: number;
          price: number;
          price_unit: "total" | "per_year" | "per_month" | "per_acre";
          latitude: number | null;
          longitude: number | null;
          status: "draft" | "pending" | "published" | "rejected" | "archived";
          created_at: string;
          updated_at: string;
          crop_type: string | null;
          water_source: "none" | "borewell" | "open_well" | "canal_river" | "rain_fed" | "other" | null;
          electricity_available: boolean | null;
          road_access: boolean | null;
          terrain: "flat" | "sloped" | "undulating" | "hilly" | "other" | null;
          has_structures: boolean | null;
          structures_note: string | null;
          document_status: "patta_rtc" | "sale_deed" | "other" | "not_specified" | null;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description?: string;
          deal_type: "sale" | "rent" | "lease";
          land_type: "agricultural" | "farmland" | "plantation" | "orchard";
          state: string;
          district: string;
          village?: string | null;
          locality?: string | null;
          acreage: number;
          price: number;
          price_unit?: "total" | "per_year" | "per_month" | "per_acre";
          latitude?: number | null;
          longitude?: number | null;
          status?: "draft" | "pending" | "published" | "rejected" | "archived";
          created_at?: string;
          updated_at?: string;
          crop_type?: string | null;
          water_source?: "none" | "borewell" | "open_well" | "canal_river" | "rain_fed" | "other" | null;
          electricity_available?: boolean | null;
          road_access?: boolean | null;
          terrain?: "flat" | "sloped" | "undulating" | "hilly" | "other" | null;
          has_structures?: boolean | null;
          structures_note?: string | null;
          document_status?: "patta_rtc" | "sale_deed" | "other" | "not_specified" | null;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string;
          deal_type?: "sale" | "rent" | "lease";
          land_type?: "agricultural" | "farmland" | "plantation" | "orchard";
          state?: string;
          district?: string;
          village?: string | null;
          locality?: string | null;
          acreage?: number;
          price?: number;
          price_unit?: "total" | "per_year" | "per_month" | "per_acre";
          latitude?: number | null;
          longitude?: number | null;
          status?: "draft" | "pending" | "published" | "rejected" | "archived";
          created_at?: string;
          updated_at?: string;
          crop_type?: string | null;
          water_source?: "none" | "borewell" | "open_well" | "canal_river" | "rain_fed" | "other" | null;
          electricity_available?: boolean | null;
          road_access?: boolean | null;
          terrain?: "flat" | "sloped" | "undulating" | "hilly" | "other" | null;
          has_structures?: boolean | null;
          structures_note?: string | null;
          document_status?: "patta_rtc" | "sale_deed" | "other" | "not_specified" | null;
        };
      };
      listing_images: {
        Relationships: [];
        Row: {
          id: string;
          listing_id: string;
          image_url: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          image_url: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          image_url?: string;
          sort_order?: number;
          created_at?: string;
        };
      };
      saved_listings: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          listing_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          listing_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          listing_id?: string;
          created_at?: string;
        };
      };
      profiles: {
        Relationships: [];
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      enquiries: {
        Relationships: [];
        Row: {
          id: string;
          listing_id: string;
          sender_id: string;
          sender_name: string;
          sender_contact: string;
          message: string;
          status: "new" | "read" | "closed";
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          sender_id: string;
          sender_name: string;
          sender_contact: string;
          message: string;
          status?: "new" | "read" | "closed";
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          sender_id?: string;
          sender_name?: string;
          sender_contact?: string;
          message?: string;
          status?: "new" | "read" | "closed";
          created_at?: string;
        };
      };
      admins: {
        Relationships: [];
        Row: {
          user_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          created_at?: string;
        };
      };
      suspended_users: {
        Relationships: [];
        Row: {
          user_id: string;
          suspended_by: string | null;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          suspended_by?: string | null;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          suspended_by?: string | null;
          reason?: string | null;
          created_at?: string;
        };
      };
      reports: {
        Relationships: [];
        Row: {
          id: string;
          reporter_id: string;
          target_type: "listing" | "user";
          listing_id: string | null;
          reported_user_id: string | null;
          reason: string;
          status: "open" | "resolved" | "dismissed";
          resolved_at: string | null;
          resolved_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          target_type: "listing" | "user";
          listing_id?: string | null;
          reported_user_id?: string | null;
          reason: string;
          status?: "open" | "resolved" | "dismissed";
          resolved_at?: string | null;
          resolved_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          target_type?: "listing" | "user";
          listing_id?: string | null;
          reported_user_id?: string | null;
          reason?: string;
          status?: "open" | "resolved" | "dismissed";
          resolved_at?: string | null;
          resolved_by?: string | null;
          created_at?: string;
        };
      };
      conversations: {
        Relationships: [];
        Row: {
          id: string;
          listing_id: string | null;
          buyer_id: string;
          owner_id: string;
          created_at: string;
          last_message_at: string;
        };
        Insert: {
          id?: string;
          listing_id?: string | null;
          buyer_id: string;
          owner_id: string;
          created_at?: string;
          last_message_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string | null;
          buyer_id?: string;
          owner_id?: string;
          created_at?: string;
          last_message_at?: string;
        };
      };
      messages: {
        Relationships: [];
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          body: string;
          created_at: string;
          read_at: string | null;
          listing_id: string | null;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          body: string;
          created_at?: string;
          read_at?: string | null;
          listing_id?: string | null;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string;
          body?: string;
          created_at?: string;
          read_at?: string | null;
          listing_id?: string | null;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
