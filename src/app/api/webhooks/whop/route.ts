import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();

    // ✅ FIXED: use req.headers directly instead of headers()
    const signature = req.headers.get('x-whop-signature');
    const webhookSecret = process.env.WHOP_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error('WHOP_WEBHOOK_SECRET not configured');
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (signature !== expectedSignature) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);
    console.log('Whop webhook received:', event.action);

    // Handle different webhook events
    switch (event.action) {
      case 'membership.created':
        await handleMembershipCreated(event.data);
        break;
      
      case 'membership.updated':
        await handleMembershipUpdated(event.data);
        break;
      
      case 'membership.cancelled':
        await handleMembershipCancelled(event.data);
        break;
      
      case 'payment.succeeded':
        await handlePaymentSucceeded(event.data);
        break;
      
      default:
        console.log('Unhandled webhook action:', event.action);
    }

    return NextResponse.json({ received: true, action: event.action });

  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

async function handleMembershipCreated(data: any) {
  try {
    const { user, membership, plan } = data;

    // Create or update user
    await supabaseAdmin.from('users').upsert({
      whop_user_id: user.id,
      email: user.email,
      updated_at: new Date().toISOString()
    });

    // Create subscription
    await supabaseAdmin.from('subscriptions').insert({
      user_id: user.id,
      plan_id: plan.id,
      whop_subscription_id: membership.id,
      status: 'active',
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(membership.expires_at).toISOString(),
      cancel_at_period_end: false
    });

    console.log('Membership created for user:', user.email);
  } catch (error) {
    console.error('Error handling membership creation:', error);
  }
}

async function handleMembershipUpdated(data: any) {
  try {
    const { membership } = data;

    await supabaseAdmin
      .from('subscriptions')
      .update({
        current_period_end: new Date(membership.expires_at).toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('whop_subscription_id', membership.id);

    console.log('Membership updated:', membership.id);
  } catch (error) {
    console.error('Error handling membership update:', error);
  }
}

async function handleMembershipCancelled(data: any) {
  try {
    const { membership } = data;

    await supabaseAdmin
      .from('subscriptions')
      .update({
        status: 'canceled',
        cancel_at_period_end: true,
        updated_at: new Date().toISOString()
      })
      .eq('whop_subscription_id', membership.id);

    console.log('Membership cancelled:', membership.id);
  } catch (error) {
    console.error('Error handling membership cancellation:', error);
  }
}

async function handlePaymentSucceeded(data: any) {
  try {
    console.log('Payment succeeded:', data);
    // Add any payment success logic here
  } catch (error) {
    console.error('Error handling payment success:', error);
  }
}