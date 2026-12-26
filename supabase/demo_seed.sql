-- QMP Demo Workspace seed. Idempotent.
-- Before running: create demo user in Supabase Auth, replace owner email below.
begin;

do $$
declare
  demo_id uuid;
  owner_id uuid;
  demo_email constant text := 'demo@anonmilo.org';
  owner_email constant text := 'REPLACE_WITH_YOUR_LOGIN_EMAIL';
  org_id constant uuid := 'd1000000-0000-4000-8000-000000000001';
  project_id constant uuid := 'd2000000-0000-4000-8000-000000000001';
  release_id constant uuid := 'd3000000-0000-4000-8000-000000000001';
  plan_id constant uuid := 'd7000000-0000-4000-8000-000000000001';
  run_id constant uuid := 'd9000000-0000-4000-8000-000000000001';
begin
  select id into demo_id from auth.users where lower(email) = demo_email;
  if demo_id is null then
    raise exception 'Demo user % not found in auth.users. Create it first.', demo_email;
  end if;

  select id into owner_id from auth.users where lower(email) = lower(owner_email);
  if owner_id is null then
    raise exception 'Owner user % not found in auth.users. Replace the placeholder email.', owner_email;
  end if;

  insert into public.profiles (id, email, full_name)
  values (demo_id, demo_email, 'Demo Viewer')
  on conflict (id) do update set email = excluded.email, full_name = excluded.full_name;

  insert into public.profiles (id, email, full_name)
  values (owner_id, owner_email, 'QA Lead')
  on conflict (id) do nothing;

  insert into public.organizations (id, name, slug, plan)
  values (org_id, 'Demo Workspace', 'demo-workspace', 'free')
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, plan = excluded.plan;

  insert into public.organization_members (organization_id, user_id, role)
  select org_id, owner_id, 'org_admin'
  where not exists (
    select 1 from public.organization_members
    where organization_id = org_id and user_id = owner_id
  );
  update public.organization_members set role = 'org_admin'
  where organization_id = org_id and user_id = owner_id;

  insert into public.organization_members (organization_id, user_id, role)
  select org_id, demo_id, 'viewer'
  where not exists (
    select 1 from public.organization_members
    where organization_id = org_id and user_id = demo_id
  );
  update public.organization_members set role = 'viewer'
  where organization_id = org_id and user_id = demo_id;

  insert into public.projects (id, organization_id, key, name, description, status)
  values (project_id, org_id, 'BANK', 'Mobile Banking App',
    'Retail mobile banking app. Demo project with requirements, test cases, plans, runs, defects, traceability and reports.',
    'active')
  on conflict (id) do update set name = excluded.name, description = excluded.description, status = excluded.status, deleted_at = null;

  insert into public.releases (id, project_id, organization_id, version_name, start_date, release_date, status, description)
  values (release_id, project_id, org_id, 'v2.4.0', current_date - 21, current_date + 14, 'in_progress',
    'Payments and onboarding refresh.')
  on conflict (id) do update set status = excluded.status, release_date = excluded.release_date, deleted_at = null;

  insert into public.milestones (id, project_id, organization_id, name, description, status, due_date)
  values ('d4000000-0000-4000-8000-000000000001', project_id, org_id,
    'v2.4 release readiness', 'Regression complete, critical defects closed, sign-off recorded.',
    'in_progress', current_date + 14)
  on conflict (id) do update set status = excluded.status, due_date = excluded.due_date, deleted_at = null;

  insert into public.requirements (id, project_id, organization_id, req_key, title, description, priority, status, type, owner_id)
  values
    ('d5000000-0000-4000-8000-000000000001', project_id, org_id, 'REQ-001', 'Secure sign-in with biometrics', 'Customers can sign in with password or biometrics on a trusted device.', 'critical', 'verified', 'functional', owner_id),
    ('d5000000-0000-4000-8000-000000000002', project_id, org_id, 'REQ-002', 'Password reset by email', 'Customers can reset a forgotten password from a single-use email link.', 'high', 'implemented', 'functional', owner_id),
    ('d5000000-0000-4000-8000-000000000003', project_id, org_id, 'REQ-003', 'Instant payment to saved payee', 'Payments to saved payees settle instantly with clear confirmation.', 'critical', 'implemented', 'functional', owner_id),
    ('d5000000-0000-4000-8000-000000000004', project_id, org_id, 'REQ-004', 'Payment confirmation and receipt', 'Every payment produces a receipt with a reference number.', 'high', 'under_review', 'functional', owner_id),
    ('d5000000-0000-4000-8000-000000000005', project_id, org_id, 'REQ-005', 'Balance and transaction history', 'Balance and searchable transaction history update after each transfer.', 'high', 'verified', 'functional', owner_id),
    ('d5000000-0000-4000-8000-000000000006', project_id, org_id, 'REQ-006', 'Accessibility WCAG 2.2 AA', 'Core flows meet WCAG 2.2 AA with screen reader support.', 'medium', 'approved', 'non_functional', owner_id)
  on conflict (id) do update set title = excluded.title, status = excluded.status, priority = excluded.priority, deleted_at = null;

  insert into public.test_cases (id, project_id, organization_id, case_key, title, description, preconditions, priority, test_type, category, automation_status, tags, author_id, estimate_minutes, status)
  values
    ('d6000000-0000-4000-8000-000000000001', project_id, org_id, 'TC-001', 'Sign in with valid credentials', 'Happy path sign-in reaches the account overview.', 'Registered customer account exists.', 'critical', 'smoke', 'Authentication', 'automated', array['auth','smoke'], owner_id, 5, 'approved'),
    ('d6000000-0000-4000-8000-000000000002', project_id, org_id, 'TC-002', 'Sign in rejected after five failed attempts', 'Account locks temporarily after repeated failures.', 'Registered customer account exists.', 'high', 'security', 'Authentication', 'manual', array['auth','security'], owner_id, 10, 'approved'),
    ('d6000000-0000-4000-8000-000000000003', project_id, org_id, 'TC-003', 'Reset password from email link', 'Single-use reset link sets a new password.', 'Customer can access account email.', 'high', 'functional', 'Authentication', 'automated', array['auth','email'], owner_id, 10, 'approved'),
    ('d6000000-0000-4000-8000-000000000004', project_id, org_id, 'TC-004', 'Biometric unlock on trusted device', 'Face or fingerprint unlock opens the app.', 'Biometrics enabled on device.', 'high', 'ui', 'Authentication', 'manual', array['auth','mobile'], owner_id, 8, 'ready'),
    ('d6000000-0000-4000-8000-000000000005', project_id, org_id, 'TC-005', 'Add new payee with IBAN validation', 'Invalid IBAN is rejected with a clear message.', 'Customer is signed in.', 'critical', 'functional', 'Payments', 'automated', array['payments','validation'], owner_id, 12, 'approved'),
    ('d6000000-0000-4000-8000-000000000006', project_id, org_id, 'TC-006', 'Instant payment to saved payee', 'Payment settles instantly and confirmation is shown.', 'Saved payee and sufficient balance.', 'critical', 'functional', 'Payments', 'automated', array['payments','smoke'], owner_id, 10, 'approved'),
    ('d6000000-0000-4000-8000-000000000007', project_id, org_id, 'TC-007', 'Payment above daily limit is blocked', 'Over-limit payment is blocked before confirmation.', 'Daily limit configured on account.', 'critical', 'security', 'Payments', 'manual', array['payments','limits'], owner_id, 10, 'approved'),
    ('d6000000-0000-4000-8000-000000000008', project_id, org_id, 'TC-008', 'Payment receipt shows reference number', 'Receipt contains amount, payee and reference.', 'Completed payment exists.', 'medium', 'ui', 'Payments', 'manual', array['payments','receipt'], owner_id, 6, 'ready'),
    ('d6000000-0000-4000-8000-000000000009', project_id, org_id, 'TC-009', 'Balance updates after incoming transfer', 'Incoming transfer updates balance without manual refresh.', 'Second account can send a transfer.', 'high', 'integration', 'Accounts', 'automated', array['accounts','balance'], owner_id, 12, 'approved'),
    ('d6000000-0000-4000-8000-000000000010', project_id, org_id, 'TC-010', 'Transaction history filter by month', 'History filters to the selected month only.', 'Transactions exist in two months.', 'medium', 'functional', 'Accounts', 'manual', array['accounts','history'], owner_id, 8, 'approved'),
    ('d6000000-0000-4000-8000-000000000011', project_id, org_id, 'TC-011', 'Screen reader labels on payment form', 'All payment fields have accessible labels.', 'Screen reader enabled.', 'medium', 'exploratory', 'Accessibility', 'manual', array['accessibility'], owner_id, 15, 'ready'),
    ('d6000000-0000-4000-8000-000000000012', project_id, org_id, 'TC-012', 'Session timeout after inactivity', 'Inactive session requires sign-in again.', 'Customer is signed in.', 'high', 'security', 'Authentication', 'automated', array['auth','session'], owner_id, 10, 'approved')
  on conflict (id) do update set title = excluded.title, status = excluded.status, priority = excluded.priority, deleted_at = null;

  insert into public.test_case_steps (id, test_case_id, step_number, action, expected_result)
  values
    ('dc000000-0000-4000-8000-000000000001', 'd6000000-0000-4000-8000-000000000001', 1, 'Open the app and enter valid credentials.', 'Sign-in form accepts the credentials.'),
    ('dc000000-0000-4000-8000-000000000002', 'd6000000-0000-4000-8000-000000000001', 2, 'Tap Sign in.', 'Account overview is shown with current balance.'),
    ('dc000000-0000-4000-8000-000000000003', 'd6000000-0000-4000-8000-000000000001', 3, 'Check the greeting and account list.', 'Correct customer name and accounts are displayed.'),
    ('dc000000-0000-4000-8000-000000000004', 'd6000000-0000-4000-8000-000000000003', 1, 'Tap Forgot password and enter account email.', 'Reset email is sent.'),
    ('dc000000-0000-4000-8000-000000000005', 'd6000000-0000-4000-8000-000000000003', 2, 'Open the reset link and set a new password.', 'Password is accepted and confirmation is shown.'),
    ('dc000000-0000-4000-8000-000000000006', 'd6000000-0000-4000-8000-000000000003', 3, 'Sign in with the new password.', 'Sign-in succeeds, old password is rejected.'),
    ('dc000000-0000-4000-8000-000000000007', 'd6000000-0000-4000-8000-000000000005', 1, 'Open Payments and tap Add payee.', 'Payee form is shown.'),
    ('dc000000-0000-4000-8000-000000000008', 'd6000000-0000-4000-8000-000000000005', 2, 'Enter an invalid IBAN and save.', 'Validation error explains the IBAN problem.'),
    ('dc000000-0000-4000-8000-000000000009', 'd6000000-0000-4000-8000-000000000005', 3, 'Correct the IBAN and save.', 'Payee is saved and appears in the payee list.'),
    ('dc000000-0000-4000-8000-000000000010', 'd6000000-0000-4000-8000-000000000006', 1, 'Select a saved payee and enter an amount.', 'Payment summary shows payee, amount and fee.'),
    ('dc000000-0000-4000-8000-000000000011', 'd6000000-0000-4000-8000-000000000006', 2, 'Confirm the payment with biometrics.', 'Payment is sent without errors.'),
    ('dc000000-0000-4000-8000-000000000012', 'd6000000-0000-4000-8000-000000000006', 3, 'Check confirmation and balance.', 'Instant confirmation with reference, balance reduced.')
  on conflict (id) do update set action = excluded.action, expected_result = excluded.expected_result;

  insert into public.test_case_requirements (test_case_id, requirement_id)
  values
    ('d6000000-0000-4000-8000-000000000001', 'd5000000-0000-4000-8000-000000000001'),
    ('d6000000-0000-4000-8000-000000000002', 'd5000000-0000-4000-8000-000000000001'),
    ('d6000000-0000-4000-8000-000000000003', 'd5000000-0000-4000-8000-000000000002'),
    ('d6000000-0000-4000-8000-000000000004', 'd5000000-0000-4000-8000-000000000001'),
    ('d6000000-0000-4000-8000-000000000005', 'd5000000-0000-4000-8000-000000000003'),
    ('d6000000-0000-4000-8000-000000000006', 'd5000000-0000-4000-8000-000000000003'),
    ('d6000000-0000-4000-8000-000000000007', 'd5000000-0000-4000-8000-000000000003'),
    ('d6000000-0000-4000-8000-000000000008', 'd5000000-0000-4000-8000-000000000004'),
    ('d6000000-0000-4000-8000-000000000009', 'd5000000-0000-4000-8000-000000000005'),
    ('d6000000-0000-4000-8000-000000000010', 'd5000000-0000-4000-8000-000000000005'),
    ('d6000000-0000-4000-8000-000000000011', 'd5000000-0000-4000-8000-000000000006'),
    ('d6000000-0000-4000-8000-000000000012', 'd5000000-0000-4000-8000-000000000001')
  on conflict do nothing;

  insert into public.test_plans (id, project_id, organization_id, title, scope, release_id, start_date, end_date, status)
  values (plan_id, project_id, org_id, 'Regression Plan v2.4',
    'Authentication, payments, accounts and accessibility regression for release v2.4.0.',
    release_id, current_date - 7, current_date + 14, 'in_progress')
  on conflict (id) do update set title = excluded.title, status = excluded.status, deleted_at = null;

  insert into public.test_suites (id, test_plan_id, organization_id, project_id, name, description, sort_order)
  values
    ('d8000000-0000-4000-8000-000000000001', plan_id, org_id, project_id, 'Smoke Suite', 'Critical paths checked on every build.', 1),
    ('d8000000-0000-4000-8000-000000000002', plan_id, org_id, project_id, 'Payments Suite', 'Payees, limits, receipts and settlement.', 2),
    ('d8000000-0000-4000-8000-000000000003', plan_id, org_id, project_id, 'Full Regression', 'Complete v2.4 regression coverage.', 3)
  on conflict (id) do update set name = excluded.name, description = excluded.description, deleted_at = null;

  insert into public.test_suite_cases (test_suite_id, test_case_id)
  select 'd8000000-0000-4000-8000-000000000001', id from public.test_cases
  where organization_id = org_id and case_key in ('TC-001','TC-003','TC-005','TC-006')
  on conflict do nothing;

  insert into public.test_suite_cases (test_suite_id, test_case_id)
  select 'd8000000-0000-4000-8000-000000000002', id from public.test_cases
  where organization_id = org_id and case_key in ('TC-005','TC-006','TC-007','TC-008')
  on conflict do nothing;

  insert into public.test_suite_cases (test_suite_id, test_case_id)
  select 'd8000000-0000-4000-8000-000000000003', id from public.test_cases
  where organization_id = org_id
  on conflict do nothing;

  insert into public.test_runs (id, project_id, test_plan_id, organization_id, name, assigned_to, status, started_at, description, configuration)
  values (run_id, project_id, plan_id, org_id, 'Sprint 12 Regression v2.4', owner_id, 'in_progress',
    now() - interval '2 days', 'Regression execution for release v2.4.0 candidate build.',
    'Android 15, iOS 18, Chrome latest')
  on conflict (id) do update set name = excluded.name, status = excluded.status, deleted_at = null;

  insert into public.test_executions (id, test_run_id, test_case_id, organization_id, tester_id, status, actual_result, comments, executed_at)
  values
    ('da000000-0000-4000-8000-000000000001', run_id, 'd6000000-0000-4000-8000-000000000001', org_id, owner_id, 'passed', 'Signed in and overview loaded.', '', now() - interval '2 days'),
    ('da000000-0000-4000-8000-000000000002', run_id, 'd6000000-0000-4000-8000-000000000002', org_id, owner_id, 'passed', 'Lockout message shown after fifth failure.', '', now() - interval '2 days'),
    ('da000000-0000-4000-8000-000000000003', run_id, 'd6000000-0000-4000-8000-000000000003', org_id, owner_id, 'failed', 'Reset link expired after 5 minutes.', 'DEF-101 raised.', now() - interval '1 day'),
    ('da000000-0000-4000-8000-000000000004', run_id, 'd6000000-0000-4000-8000-000000000004', org_id, owner_id, 'passed', 'Biometric unlock succeeded on both platforms.', '', now() - interval '1 day'),
    ('da000000-0000-4000-8000-000000000005', run_id, 'd6000000-0000-4000-8000-000000000005', org_id, owner_id, 'passed', 'Invalid IBAN rejected, valid IBAN saved.', '', now() - interval '1 day'),
    ('da000000-0000-4000-8000-000000000006', run_id, 'd6000000-0000-4000-8000-000000000006', org_id, owner_id, 'failed', 'Confirmation took 40 seconds.', 'DEF-102 raised, payment itself settled.', now() - interval '6 hours'),
    ('da000000-0000-4000-8000-000000000007', run_id, 'd6000000-0000-4000-8000-000000000007', org_id, owner_id, 'blocked', 'Limit configuration missing in test environment.', 'Waiting for test data fix.', now() - interval '6 hours'),
    ('da000000-0000-4000-8000-000000000008', run_id, 'd6000000-0000-4000-8000-000000000008', org_id, owner_id, 'passed', 'Receipt reference visible and correct.', '', now() - interval '5 hours'),
    ('da000000-0000-4000-8000-000000000009', run_id, 'd6000000-0000-4000-8000-000000000009', org_id, owner_id, 'passed', 'Balance updated within seconds.', '', now() - interval '5 hours'),
    ('da000000-0000-4000-8000-000000000010', run_id, 'd6000000-0000-4000-8000-000000000010', org_id, owner_id, 'passed', 'Month filter returned correct transactions.', '', now() - interval '4 hours'),
    ('da000000-0000-4000-8000-000000000011', run_id, 'd6000000-0000-4000-8000-000000000011', org_id, owner_id, 'not_run', '', 'Scheduled with accessibility pass.', null),
    ('da000000-0000-4000-8000-000000000012', run_id, 'd6000000-0000-4000-8000-000000000012', org_id, owner_id, 'retest', 'Timeout worked, retest after fix.', 'Verify on new build.', now() - interval '3 hours')
  on conflict (id) do update set status = excluded.status, actual_result = excluded.actual_result, comments = excluded.comments, executed_at = excluded.executed_at;

  insert into public.defects (id, project_id, organization_id, defect_key, summary, description, severity, priority, status, environment, steps_to_reproduce, expected_result, actual_result, assigned_to, reporter_id, test_case_id, test_execution_id)
  values
    ('db000000-0000-4000-8000-000000000001', project_id, org_id, 'DEF-101', 'Password reset link expires too early', 'Reset link expires after 5 minutes instead of 60.', 'major', 'high', 'open', 'Android 15, Chrome latest', 'Request reset, wait 6 minutes, open link.', 'Link works for 60 minutes.', 'Link shows expired message.', owner_id, owner_id, 'd6000000-0000-4000-8000-000000000003', 'da000000-0000-4000-8000-000000000003'),
    ('db000000-0000-4000-8000-000000000002', project_id, org_id, 'DEF-102', 'Instant payment confirmation delayed', 'Confirmation screen appears after about 40 seconds although payment settles instantly.', 'critical', 'critical', 'in_progress', 'iOS 18, Android 15', 'Pay saved payee and confirm with biometrics.', 'Confirmation within 3 seconds.', 'Spinner for about 40 seconds.', owner_id, owner_id, 'd6000000-0000-4000-8000-000000000006', 'da000000-0000-4000-8000-000000000006'),
    ('db000000-0000-4000-8000-000000000003', project_id, org_id, 'DEF-103', 'Daily limit message is unclear', 'Over-limit message does not state the limit or remaining amount.', 'major', 'medium', 'ready_for_retest', 'Android 15', 'Attempt payment above daily limit.', 'Message states limit and remaining amount.', 'Generic payment failed message.', owner_id, owner_id, 'd6000000-0000-4000-8000-000000000007', 'da000000-0000-4000-8000-000000000007'),
    ('db000000-0000-4000-8000-000000000004', project_id, org_id, 'DEF-104', 'Receipt reference truncated on small screens', 'Reference number wraps off screen on narrow devices.', 'minor', 'low', 'fixed', 'Android, small display', 'Open receipt on a narrow device.', 'Full reference visible.', 'Reference truncated.', owner_id, owner_id, 'd6000000-0000-4000-8000-000000000008', null),
    ('db000000-0000-4000-8000-000000000005', project_id, org_id, 'DEF-105', 'Balance refresh required manual reload', 'Incoming transfer did not update balance automatically.', 'major', 'high', 'closed', 'iOS 18', 'Receive transfer while overview is open.', 'Balance updates automatically.', 'Old balance until reload.', owner_id, owner_id, 'd6000000-0000-4000-8000-000000000009', null)
  on conflict (id) do update set summary = excluded.summary, status = excluded.status, severity = excluded.severity, deleted_at = null;

  insert into public.comments (id, entity_type, entity_id, author_id, author_name, author_email, content)
  values
    ('dd000000-0000-4000-8000-000000000001', 'defect', 'db000000-0000-4000-8000-000000000002', owner_id, 'QA Lead', owner_email, 'Reproduced on both platforms. Backend settlement is instant, delay is in confirmation polling.'),
    ('dd000000-0000-4000-8000-000000000002', 'test_case', 'd6000000-0000-4000-8000-000000000006', owner_id, 'QA Lead', owner_email, 'Keep this in smoke suite. It is the highest value payment path.')
  on conflict (id) do update set content = excluded.content;
end;
$$;

commit;

select 'organizations' as item, count(*) from public.organizations where slug = 'demo-workspace'
union all select 'projects', count(*) from public.projects where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'requirements', count(*) from public.requirements where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'test_cases', count(*) from public.test_cases where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'test_plans', count(*) from public.test_plans where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'test_suites', count(*) from public.test_suites where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'test_runs', count(*) from public.test_runs where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'executions', count(*) from public.test_executions where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'defects', count(*) from public.defects where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'members', count(*) from public.organization_members where organization_id = 'd1000000-0000-4000-8000-000000000001'
union all select 'demo_confirmed', count(*) from auth.users where lower(email) = 'demo@anonmilo.org' and email_confirmed_at is not null;
