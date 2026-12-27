export type ListingType = "angebot" | "anfrage";
export type UserRole = "user" | "admin";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          first_name: string;
          last_name: string;
          phone: string;
          show_phone: boolean;
          telegram_chat_id: number | null;
          role: UserRole;
          avatar_color: string;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          first_name: string;
          last_name: string;
          phone: string;
          show_phone?: boolean;
          telegram_chat_id?: number | null;
          role?: UserRole;
          avatar_color: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          first_name?: string;
          last_name?: string;
          show_phone?: boolean;
          telegram_chat_id?: number | null;
          role?: UserRole;
          avatar_color?: string;
          avatar_url?: string | null;
        };
      };
      listings: {
        Row: {
          id: string;
          user_id: string;
          type: ListingType;
          origin_label: string;
          origin_city: string;
          origin_lat: number | null;
          origin_lng: number | null;
          destination_label: string;
          destination_city: string;
          destination_lat: number | null;
          destination_lng: number | null;
          departure_at: string;
          seats: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: ListingType;
          origin_label: string;
          origin_city: string;
          origin_lat: number | null;
          origin_lng: number | null;
          destination_label: string;
          destination_city: string;
          destination_lat: number | null;
          destination_lng: number | null;
          departure_at: string;
          seats: number;
          notes?: string | null;
        };
        Update: {
          type?: ListingType;
          origin_label?: string;
          origin_city?: string;
          origin_lat?: number | null;
          origin_lng?: number | null;
          destination_label?: string;
          destination_city?: string;
          destination_lat?: number | null;
          destination_lng?: number | null;
          departure_at?: string;
          seats?: number;
          notes?: string | null;
        };
      };
      listings_archive: {
        Row: {
          id: string;
          user_id: string;
          type: ListingType;
          origin_label: string;
          origin_city: string;
          origin_lat: number | null;
          origin_lng: number | null;
          destination_label: string;
          destination_city: string;
          destination_lat: number | null;
          destination_lng: number | null;
          departure_at: string;
          seats: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: ListingType;
          origin_label: string;
          origin_city: string;
          origin_lat: number | null;
          origin_lng: number | null;
          destination_label: string;
          destination_city: string;
          destination_lat: number | null;
          destination_lng: number | null;
          departure_at: string;
          seats: number;
          notes?: string | null;
        };
        Update: {
          type?: ListingType;
          origin_label?: string;
          origin_city?: string;
          origin_lat?: number | null;
          origin_lng?: number | null;
          destination_label?: string;
          destination_city?: string;
          destination_lat?: number | null;
          destination_lng?: number | null;
          departure_at?: string;
          seats?: number;
          notes?: string | null;
        };
      };
      favorite_places: {
        Row: {
          id: string;
          user_id: string;
          name: string | null;
          label: string;
          city: string;
          lat: number | null;
          lng: number | null;
          address: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          name?: string | null;
          label: string;
          city: string;
          lat: number | null;
          lng: number | null;
          address: string | null;
        };
        Update: {
          label?: string;
          name?: string | null;
          city?: string;
          lat?: number | null;
          lng?: number | null;
          address?: string | null;
        };
      };
      legal_contact: {
        Row: {
          id: true;
          name: string;
          address: string;
          email: string;
        };
        Insert: {
          id?: true;
          name: string;
          address: string;
          email: string;
        };
        Update: {
          name?: string;
          address?: string;
          email?: string;
        };
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh_key: string;
          auth_key: string;
          device_label: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh_key: string;
          auth_key: string;
          device_label?: string | null;
        };
        Update: {
          endpoint?: string;
          p256dh_key?: string;
          auth_key?: string;
          device_label?: string | null;
        };
      };
    };
    Functions: {
      get_phones: {
        Args: { p_ids: string[] };
        Returns: { id: string; phone: string }[];
      };
      find_matches: {
        Args: { p_listing_id: string };
        Returns: {
          listing_id: string;
          user_id: string;
          origin_label: string;
          destination_label: string;
          departure_at: string;
          seats: number;
          distance_origin_km: number;
          distance_destination_km: number;
        }[];
      };
      haversine_km: {
        Args: {
          lat1: number;
          lng1: number;
          lat2: number;
          lng2: number;
        };
        Returns: number;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      listing_type: ListingType;
      user_role: UserRole;
    };
  };
}
