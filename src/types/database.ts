export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      customer_push_subscriptions: {
        Row: {
          created_at: string;
          id: string;
          order_id: string;
          platform: string;
          subscription_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          order_id: string;
          platform?: string;
          subscription_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_id?: string;
          platform?: string;
          subscription_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customer_push_subscriptions_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_tokens: {
        Row: {
          created_at: string;
          expires_at: string;
          id: string;
          order_id: string;
          token: string;
        };
        Insert: {
          created_at?: string;
          expires_at: string;
          id?: string;
          order_id: string;
          token: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string;
          id?: string;
          order_id?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_tokens_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          id: string;
          items: NonNullable<Json>;
          order_number: number;
          status: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          items: NonNullable<Json>;
          order_number?: number;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          items?: NonNullable<Json>;
          order_number?: number;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
