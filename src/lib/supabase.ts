import { createClient } from '@supabase/supabase-js';

// Environment validation
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
}
if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

// Browser-safe Supabase client (single instance)
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

// --- TypeScript Interfaces ---

export interface User {
  id: string;
  email: string;
  full_name?: string;
  role: 'user' | 'admin';
  whop_user_id?: string;
  status: 'trial' | 'active' | 'cancelled' | 'expired' | 'suspended';
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  name: string;
  display_name: string;
  price: number;
  billing_period: 'monthly' | 'yearly';
  quotas: {
    [key: string]: number | undefined;
    api_calls?: number;
    team_members?: number;
    integrations?: number;
  };
  features: { [key: string]: boolean };
  whop_plan_id?: string;
  is_custom: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_id: string;
  status: 'active' | 'cancelled' | 'expired' | 'past_due' | 'trialing';
  whop_subscription_id?: string;
  start_date: string;
  end_date?: string;
  cancel_at_period_end: boolean;
  cancelled_at?: string;
  created_at: string;
  updated_at: string;
  plan?: Plan;
}

export interface UserSettings {
  id: string;
  user_id: string;
  notifications: {
    email: boolean;
    push: boolean;
    marketing: boolean;
  };
  appearance: {
    theme: string;
    language: string;
  };
  security: {
    two_factor_enabled: boolean;
    session_timeout: number;
  };
  privacy: {
    profile_visibility: string;
    data_collection: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface UsageLog {
  id: string;
  user_id: string;
  action: string;
  resource_type?: string;
  count: number;
  metadata: any;
  created_at: string;
}

export interface Item {
  id: string;
  name: string;
  description?: string;
  type: 'product' | 'service' | 'addon';
  price: number;
  currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  item_id: string;
  whop_order_id?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface EnterpriseQuote {
  id: string;
  user_id?: string;
  company_name: string;
  contact_email: string;
  contact_name: string;
  phone?: string;
  requirements: string;
  estimated_workflows?: number;
  estimated_executions?: number;
  status: 'pending' | 'reviewing' | 'quoted' | 'accepted' | 'rejected';
  quoted_price?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionWithPlan extends Subscription {
  plan: Plan;
}