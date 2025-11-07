import { supabaseAdmin } from './supabase-admin';
import type { Subscription, Plan } from './supabase';

export interface QuotaCheck {
  allowed: boolean;
  remaining?: number;
  limit?: number;
  resetDate?: Date;
  message?: string;
}

export class QuotaService {
  static async checkQuota(
    userId: string,
    action: string,
    count: number = 1
  ): Promise<QuotaCheck> {
    try {
      // Get user's subscription with plan
      const { data: subscription, error } = await supabaseAdmin
        .from('subscriptions')
        .select(`
          *,
          plan:plans(*)
        `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .single();

      if (error || !subscription) {
        return {
          allowed: false,
          message: 'No active subscription found'
        };
      }

      const plan = subscription.plan as Plan;
      const quotas = subscription.custom_quotas || plan.quotas;

      // Map action to quota key
      let quotaLimit = 0;
      let quotaKey = '';

      switch (action) {
        case 'api_call':
        case 'create_item':
        case 'update_item':
          quotaKey = 'api_calls';
          quotaLimit = quotas.api_calls;
          break;
        case 'add_team_member':
          quotaKey = 'team_members';
          quotaLimit = quotas.team_members;
          break;
        case 'add_integration':
          quotaKey = 'integrations';
          quotaLimit = quotas.integrations;
          break;
        default:
          return { allowed: true };
      }

      // -1 means unlimited
      if (quotaLimit === -1) {
        return { allowed: true, limit: -1 };
      }

      // Calculate current billing period
      const startDate = new Date(subscription.start_date);
      const now = new Date();
      
      const currentPeriodStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        startDate.getDate()
      );
      
      if (currentPeriodStart > now) {
        currentPeriodStart.setMonth(currentPeriodStart.getMonth() - 1);
      }

      // Get current usage
      const { data: usageLogs } = await supabaseAdmin
        .from('usage_logs')
        .select('count')
        .eq('user_id', userId)
        .eq('action', action)
        .gte('created_at', currentPeriodStart.toISOString());

      const currentUsage = usageLogs?.reduce((sum, log) => sum + log.count, 0) || 0;
      const remaining = quotaLimit - currentUsage;

      if (currentUsage + count > quotaLimit) {
        return {
          allowed: false,
          remaining: Math.max(0, remaining),
          limit: quotaLimit,
          message: `Quota exceeded. Used ${currentUsage} of ${quotaLimit} ${quotaKey}`
        };
      }

      const nextResetDate = new Date(currentPeriodStart);
      nextResetDate.setMonth(nextResetDate.getMonth() + 1);

      return {
        allowed: true,
        remaining: remaining - count,
        limit: quotaLimit,
        resetDate: nextResetDate
      };
    } catch (error) {
      console.error('Quota check error:', error);
      return {
        allowed: false,
        message: 'Internal error checking quota'
      };
    }
  }

  static async logUsage(
    userId: string,
    action: string,
    resourceType?: string,
    count: number = 1,
    metadata: any = {}
  ): Promise<void> {
    try {
      await supabaseAdmin.from('usage_logs').insert({
        user_id: userId,
        action,
        resource_type: resourceType,
        count,
        metadata
      });
    } catch (error) {
      console.error('Error logging usage:', error);
    }
  }

  static async getUsageStats(userId: string, periodStart?: Date) {
    const startDate = periodStart || new Date();
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const { data: logs } = await supabaseAdmin
      .from('usage_logs')
      .select('action, count')
      .eq('user_id', userId)
      .gte('created_at', startDate.toISOString());

    const stats: Record<string, number> = {};
    logs?.forEach(log => {
      if (!stats[log.action]) stats[log.action] = 0;
      stats[log.action] += log.count;
    });

    return stats;
  }
}