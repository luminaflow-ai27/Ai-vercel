import { supabaseAdmin } from './supabase-admin';
import type { User } from './supabase';

export async function getUserById(userId: string): Promise<User | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching user:', error);
      return null;
    }

    return data as User;
  } catch (error) {
    console.error('Error in getUserById:', error);
    return null;
  }
}

export async function getUserWithSubscription(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select(`
        *,
        subscription:subscriptions(
          *,
          plan:plans(*)
        )
      `)
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching user with subscription:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in getUserWithSubscription:', error);
    return null;
  }
}

export async function isAdmin(userId: string): Promise<boolean> {
  const user = await getUserById(userId);
  return user?.role === 'admin';
}

export function isAdminEmail(email: string): boolean {
  const adminEmails = process.env.ADMIN_EMAILS?.split(',').map(e => e.trim()) || [];
  return adminEmails.includes(email);
}