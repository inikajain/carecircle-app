import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && key && !url.includes('YOUR_PROJECT'));
export const supabase = isSupabaseConfigured ? createClient(url!, key!) : null;

export type CareProfile = {
  id: string;
  full_name?: string | null;
  role?: 'parent' | 'elder' | 'buddy' | 'admin' | string | null;
  email?: string | null;
};