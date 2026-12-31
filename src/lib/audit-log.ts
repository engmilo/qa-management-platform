import type { SupabaseClient } from '@supabase/supabase-js';

type AuditParams = {
  organizationId: string | null | undefined;
  userId?: string | null;
  userEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  entityName?: string | null;
  details?: Record<string, unknown>;
};

type AuditResult = { success: true } | { success: false; error: string };

export async function logAudit(supabase: SupabaseClient, params: AuditParams): Promise<AuditResult> {
  if (!params.organizationId) {
    console.warn('[audit-log] Missing organizationId for action:', params.action);
    return { success: false, error: 'Missing organizationId' };
  }
  try {
    const { error } = await supabase.from('audit_logs').insert({
      organization_id: params.organizationId,
      user_id: params.userId ?? null,
      user_email: params.userEmail ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      entity_name: params.entityName ?? null,
      details: params.details ?? {},
    });
    if (error) {
      console.error('[audit-log] Insert failed', { action: params.action, organizationId: params.organizationId, error: error.message });
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[audit-log] Unexpected error', { action: params.action, organizationId: params.organizationId, error: message });
    return { success: false, error: message };
  }
}
