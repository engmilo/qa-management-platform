begin;

revoke all on table
  public.api_key_audit_log,
  public.audit_logs,
  public.profiles,
  public.user_2fa
from public, anon;

revoke truncate, references, trigger on table
  public.api_key_audit_log,
  public.audit_logs,
  public.profiles,
  public.user_2fa
from authenticated;

commit;
