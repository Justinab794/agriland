/**
 * Hand-written mirror of the schema across every migration in
 * `supabase/migrations/`, most recently
 * `20260913010000_extend_reports_targets.sql` — that migration (and
 * `20260913000000_grant_service_role_privileges.sql`) have NOT been
 * applied to the live project yet; this file is kept ahead of the live
 * schema so the application code type-checks against the schema those
 * migrations will create once run manually in the Supabase SQL Editor.
 *
 * Normally this file would be generated with
 * `supabase gen types typescript --linked` once the project is linked via
 * the Supabase CLI. That still hasn't happened in this environment (no CLI
 * link/project ref/access token configured here — confirmed again while
 * updating this file: `supabase gen types typescript --linked` still fails
 * with `LegacyProjectNotLinkedError` even though the migration itself has
 * been applied to the live project), so it's maintained by hand for now —
 * keep it in sync with the migrations until a real `gen types` step
 * replaces it.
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
          target_type: "listing" | "product" | "equipment_service" | "user";
          listing_id: string | null;
          product_id: string | null;
          equipment_service_id: string | null;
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
          target_type: "listing" | "product" | "equipment_service" | "user";
          listing_id?: string | null;
          product_id?: string | null;
          equipment_service_id?: string | null;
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
          target_type?: "listing" | "product" | "equipment_service" | "user";
          listing_id?: string | null;
          product_id?: string | null;
          equipment_service_id?: string | null;
          reported_user_id?: string | null;
          reason?: string;
          status?: "open" | "resolved" | "dismissed";
          resolved_at?: string | null;
          resolved_by?: string | null;
          created_at?: string;
        };
      };
      product_categories: {
        Relationships: [];
        Row: {
          id: string;
          slug: string;
          name: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      products: {
        Relationships: [];
        Row: {
          id: string;
          vendor_id: string;
          category_id: string;
          title: string;
          description: string;
          brand: string | null;
          is_organic: boolean | null;
          price: number;
          price_unit: "per_unit" | "per_kg" | "per_quintal" | "per_litre" | "total";
          unit_label: string | null;
          quantity_available: number | null;
          state: string;
          district: string;
          village: string | null;
          locality: string | null;
          latitude: number | null;
          longitude: number | null;
          status: "draft" | "pending" | "published" | "rejected" | "archived";
          availability: "in_stock" | "out_of_stock" | "made_to_order" | "seasonal";
          featured_until: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          vendor_id: string;
          category_id: string;
          title: string;
          description?: string;
          brand?: string | null;
          is_organic?: boolean | null;
          price: number;
          price_unit?: "per_unit" | "per_kg" | "per_quintal" | "per_litre" | "total";
          unit_label?: string | null;
          quantity_available?: number | null;
          state: string;
          district: string;
          village?: string | null;
          locality?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          status?: "draft" | "pending" | "published" | "rejected" | "archived";
          availability?: "in_stock" | "out_of_stock" | "made_to_order" | "seasonal";
          featured_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          vendor_id?: string;
          category_id?: string;
          title?: string;
          description?: string;
          brand?: string | null;
          is_organic?: boolean | null;
          price?: number;
          price_unit?: "per_unit" | "per_kg" | "per_quintal" | "per_litre" | "total";
          unit_label?: string | null;
          quantity_available?: number | null;
          state?: string;
          district?: string;
          village?: string | null;
          locality?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          status?: "draft" | "pending" | "published" | "rejected" | "archived";
          availability?: "in_stock" | "out_of_stock" | "made_to_order" | "seasonal";
          featured_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      product_images: {
        Relationships: [];
        Row: {
          id: string;
          product_id: string;
          image_url: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          image_url: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          image_url?: string;
          sort_order?: number;
          created_at?: string;
        };
      };
      vendor_profiles: {
        Relationships: [];
        Row: {
          id: string;
          business_name: string | null;
          business_description: string | null;
          whatsapp_number: string | null;
          logo_url: string | null;
          store_address: string | null;
          gstin: string | null;
          is_verified: boolean;
          subscription_tier: "free" | "basic" | "pro";
          subscription_expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          business_name?: string | null;
          business_description?: string | null;
          whatsapp_number?: string | null;
          logo_url?: string | null;
          store_address?: string | null;
          gstin?: string | null;
          is_verified?: boolean;
          subscription_tier?: "free" | "basic" | "pro";
          subscription_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          business_name?: string | null;
          business_description?: string | null;
          whatsapp_number?: string | null;
          logo_url?: string | null;
          store_address?: string | null;
          gstin?: string | null;
          is_verified?: boolean;
          subscription_tier?: "free" | "basic" | "pro";
          subscription_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      saved_products: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          created_at?: string;
        };
      };
      equipment_service_categories: {
        Relationships: [];
        Row: {
          id: string;
          listing_type: "equipment" | "service";
          slug: string;
          name: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          listing_type: "equipment" | "service";
          slug: string;
          name: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          listing_type?: "equipment" | "service";
          slug?: string;
          name?: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      equipment_services: {
        Relationships: [];
        Row: {
          id: string;
          owner_id: string;
          category_id: string;
          listing_type: "equipment" | "service";
          title: string;
          description: string;
          brand: string | null;
          model: string | null;
          year: number | null;
          condition: "new" | "used" | "refurbished" | null;
          pricing_type:
            | "fixed"
            | "per_hour"
            | "per_day"
            | "per_acre"
            | "per_trip"
            | "per_unit"
            | "negotiable"
            | "contact_for_price";
          price_amount: number | null;
          unit_label: string | null;
          location_note: string | null;
          status: "draft" | "pending" | "published" | "rejected" | "archived";
          featured_until: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          category_id: string;
          listing_type: "equipment" | "service";
          title: string;
          description: string;
          brand?: string | null;
          model?: string | null;
          year?: number | null;
          condition?: "new" | "used" | "refurbished" | null;
          pricing_type:
            | "fixed"
            | "per_hour"
            | "per_day"
            | "per_acre"
            | "per_trip"
            | "per_unit"
            | "negotiable"
            | "contact_for_price";
          price_amount?: number | null;
          unit_label?: string | null;
          location_note?: string | null;
          status?: "draft" | "pending" | "published" | "rejected" | "archived";
          featured_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          category_id?: string;
          listing_type?: "equipment" | "service";
          title?: string;
          description?: string;
          brand?: string | null;
          model?: string | null;
          year?: number | null;
          condition?: "new" | "used" | "refurbished" | null;
          pricing_type?:
            | "fixed"
            | "per_hour"
            | "per_day"
            | "per_acre"
            | "per_trip"
            | "per_unit"
            | "negotiable"
            | "contact_for_price";
          price_amount?: number | null;
          unit_label?: string | null;
          location_note?: string | null;
          status?: "draft" | "pending" | "published" | "rejected" | "archived";
          featured_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      equipment_service_images: {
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
      saved_equipment_services: {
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
          product_id: string | null;
          equipment_service_id: string | null;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          body: string;
          created_at?: string;
          read_at?: string | null;
          listing_id?: string | null;
          product_id?: string | null;
          equipment_service_id?: string | null;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string;
          body?: string;
          created_at?: string;
          read_at?: string | null;
          listing_id?: string | null;
          product_id?: string | null;
          equipment_service_id?: string | null;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
