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

export async function logAudit(supabase: SupabaseClient, params: AuditParams) {
  try {
    if (!params.organizationId) return;
    await supabase.from('audit_logs').insert({
      organization_id: params.organizationId,
      user_id: params.userId ?? null,
      user_email: params.userEmail ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      entity_name: params.entityName ?? null,
      details: params.details ?? {},
    });
  } catch {
    // Audit logging must never break Trash / Restore
  }
}
