


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."api_test_status" AS ENUM (
    'pending',
    'running',
    'passed',
    'failed',
    'skipped'
);


ALTER TYPE "public"."api_test_status" OWNER TO "postgres";


CREATE TYPE "public"."api_test_type" AS ENUM (
    'contract',
    'functional',
    'performance',
    'security'
);


ALTER TYPE "public"."api_test_type" OWNER TO "postgres";


CREATE TYPE "public"."automation_status" AS ENUM (
    'manual',
    'automated',
    'to_automate',
    'not_automatable'
);


ALTER TYPE "public"."automation_status" OWNER TO "postgres";


CREATE TYPE "public"."defect_severity" AS ENUM (
    'trivial',
    'minor',
    'major',
    'critical',
    'blocker'
);


ALTER TYPE "public"."defect_severity" OWNER TO "postgres";


CREATE TYPE "public"."defect_status" AS ENUM (
    'new',
    'open',
    'in_progress',
    'fixed',
    'ready_for_retest',
    'reopened',
    'closed',
    'rejected'
);


ALTER TYPE "public"."defect_status" OWNER TO "postgres";


CREATE TYPE "public"."execution_status" AS ENUM (
    'not_run',
    'passed',
    'failed',
    'blocked',
    'not_applicable',
    'retest'
);


ALTER TYPE "public"."execution_status" OWNER TO "postgres";


CREATE TYPE "public"."performance_test_status" AS ENUM (
    'pending',
    'running',
    'completed',
    'failed',
    'cancelled'
);


ALTER TYPE "public"."performance_test_status" OWNER TO "postgres";


CREATE TYPE "public"."performance_test_type" AS ENUM (
    'load',
    'stress',
    'spike',
    'soak',
    'smoke'
);


ALTER TYPE "public"."performance_test_type" OWNER TO "postgres";


CREATE TYPE "public"."req_priority" AS ENUM (
    'low',
    'medium',
    'high',
    'critical'
);


ALTER TYPE "public"."req_priority" OWNER TO "postgres";


CREATE TYPE "public"."req_status" AS ENUM (
    'draft',
    'under_review',
    'approved',
    'implemented',
    'verified',
    'rejected',
    'in_review'
);


ALTER TYPE "public"."req_status" OWNER TO "postgres";


CREATE TYPE "public"."req_type" AS ENUM (
    'functional',
    'non_functional',
    'business',
    'performance',
    'security',
    'technical',
    'user_story',
    'automation',
    'regression',
    'e2e'
);


ALTER TYPE "public"."req_type" OWNER TO "postgres";


CREATE TYPE "public"."test_priority" AS ENUM (
    'low',
    'medium',
    'high',
    'critical'
);


ALTER TYPE "public"."test_priority" OWNER TO "postgres";


CREATE TYPE "public"."test_type" AS ENUM (
    'functional',
    'regression',
    'integration',
    'system',
    'api',
    'ui',
    'performance',
    'security',
    'exploratory',
    'uat',
    'smoke',
    'usability',
    'automation',
    'e2e'
);


ALTER TYPE "public"."test_type" OWNER TO "postgres";


CREATE TYPE "public"."user_role" AS ENUM (
    'super_admin',
    'org_admin',
    'qa_manager',
    'qa_engineer',
    'developer',
    'viewer'
);


ALTER TYPE "public"."user_role" OWNER TO "postgres";


CREATE TYPE "public"."visual_baseline_status" AS ENUM (
    'active',
    'archived'
);


ALTER TYPE "public"."visual_baseline_status" OWNER TO "postgres";


CREATE TYPE "public"."visual_test_status" AS ENUM (
    'pending',
    'running',
    'completed',
    'changes_detected',
    'approved',
    'failed'
);


ALTER TYPE "public"."visual_test_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_organization_ids"("user_uuid" "uuid") RETURNS SETOF "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN QUERY
    SELECT organization_id FROM organization_members WHERE user_id = user_uuid;
END;
$$;


ALTER FUNCTION "public"."get_user_organization_ids"("user_uuid" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;


ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_profile_from_auth_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  profile_email text;
  profile_name text;
  auth_name text;
BEGIN
  profile_email := NULLIF(BTRIM(NEW.email), '');
  IF profile_email IS NULL THEN
    RETURN NEW;
  END IF;

  auth_name := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name')), '');
  profile_name := COALESCE(auth_name, NULLIF(SPLIT_PART(profile_email, '@', 1), ''), 'QA User');

  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, profile_email, profile_name)
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = CASE
      WHEN auth_name IS NOT NULL THEN EXCLUDED.full_name
      WHEN NULLIF(BTRIM(public.profiles.full_name), '') IS NULL THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."sync_profile_from_auth_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."api_key_audit_log" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "api_key_id" "uuid" NOT NULL,
    "action" "text" NOT NULL,
    "old_key_id" "uuid",
    "new_key_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "details" "jsonb"
);


ALTER TABLE "public"."api_key_audit_log" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."api_keys" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "key_hash" "text" NOT NULL,
    "key_prefix" "text" NOT NULL,
    "created_by" "uuid",
    "created_by_email" "text",
    "is_active" boolean DEFAULT true NOT NULL,
    "revoked_at" timestamp with time zone,
    "last_used_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "scopes" "text"[] DEFAULT ARRAY['runs:write'::"text"] NOT NULL,
    "key_last4" "text",
    "expires_at" timestamp with time zone,
    "user_id" "uuid",
    "prefix" "text",
    "last_4" "text",
    "status" "text" DEFAULT 'active'::"text",
    "rotated_from_id" "uuid",
    "rotated_to_id" "uuid",
    "grace_ends_at" timestamp with time zone
);


ALTER TABLE "public"."api_keys" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."api_test_cases" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "collection_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "method" character varying(10) NOT NULL,
    "path" character varying(500) NOT NULL,
    "headers" "jsonb" DEFAULT '{}'::"jsonb",
    "query_params" "jsonb" DEFAULT '{}'::"jsonb",
    "body" "jsonb",
    "assertions" "jsonb" DEFAULT '[]'::"jsonb",
    "test_type" "public"."api_test_type" DEFAULT 'functional'::"public"."api_test_type",
    "order_index" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."api_test_cases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."api_test_collections" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "description" "text",
    "spec_type" character varying(50),
    "spec_content" "jsonb" DEFAULT '{}'::"jsonb",
    "base_url" character varying(500),
    "headers" "jsonb" DEFAULT '{}'::"jsonb",
    "auth_config" "jsonb" DEFAULT '{}'::"jsonb",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."api_test_collections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."api_test_results" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "run_id" "uuid" NOT NULL,
    "test_case_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "status" "public"."api_test_status" DEFAULT 'pending'::"public"."api_test_status",
    "request" "jsonb" DEFAULT '{}'::"jsonb",
    "response" "jsonb" DEFAULT '{}'::"jsonb",
    "response_time_ms" integer,
    "status_code" integer,
    "assertions_passed" integer DEFAULT 0,
    "assertions_failed" integer DEFAULT 0,
    "assertion_details" "jsonb" DEFAULT '[]'::"jsonb",
    "error_message" "text",
    "executed_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."api_test_results" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."api_test_runs" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "collection_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255),
    "status" "public"."api_test_status" DEFAULT 'pending'::"public"."api_test_status",
    "environment" character varying(100),
    "variables" "jsonb" DEFAULT '{}'::"jsonb",
    "started_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "summary" "jsonb" DEFAULT '{}'::"jsonb",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."api_test_runs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."audit_logs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "user_email" "text",
    "action" "text" NOT NULL,
    "entity_type" "text" NOT NULL,
    "entity_id" "uuid",
    "entity_name" "text",
    "details" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."audit_logs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."comments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "entity_type" "text" NOT NULL,
    "entity_id" "uuid" NOT NULL,
    "author_id" "uuid",
    "author_name" "text",
    "author_email" "text",
    "content" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "comments_entity_type_check" CHECK (("entity_type" = ANY (ARRAY['test_case'::"text", 'defect'::"text"])))
);


ALTER TABLE "public"."comments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."defects" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "defect_key" character varying(30) NOT NULL,
    "summary" character varying(255) NOT NULL,
    "description" "text",
    "severity" "public"."defect_severity" DEFAULT 'major'::"public"."defect_severity",
    "priority" "public"."test_priority" DEFAULT 'medium'::"public"."test_priority",
    "status" "public"."defect_status" DEFAULT 'new'::"public"."defect_status",
    "environment" character varying(100),
    "steps_to_reproduce" "text",
    "expected_result" "text",
    "actual_result" "text",
    "assigned_to" "uuid",
    "reporter_id" "uuid",
    "test_case_id" "uuid",
    "test_execution_id" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."defects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."execution_steps" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "test_execution_id" "uuid" NOT NULL,
    "step_number" integer NOT NULL,
    "status" "public"."execution_status" DEFAULT 'not_run'::"public"."execution_status",
    "actual_result" "text"
);


ALTER TABLE "public"."execution_steps" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."milestones" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid",
    "name" "text" NOT NULL,
    "description" "text",
    "status" "text" DEFAULT 'planned'::"text" NOT NULL,
    "due_date" "date",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone,
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."milestones" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organization_members" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "public"."user_role" DEFAULT 'qa_engineer'::"public"."user_role" NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."organization_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organizations" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" character varying(255) NOT NULL,
    "slug" character varying(100) NOT NULL,
    "plan" character varying(50) DEFAULT 'enterprise'::character varying,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."organizations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."performance_test_results" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "performance_test_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "timestamp" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "vus" integer,
    "rps" numeric(10,2),
    "latency_p50" numeric(10,2),
    "latency_p90" numeric(10,2),
    "latency_p95" numeric(10,2),
    "latency_p99" numeric(10,2),
    "error_rate" numeric(5,4),
    "checks_passed" integer DEFAULT 0,
    "checks_failed" integer DEFAULT 0,
    "data_received" bigint DEFAULT 0,
    "data_sent" bigint DEFAULT 0
);


ALTER TABLE "public"."performance_test_results" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."performance_tests" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "description" "text",
    "test_type" "public"."performance_test_type" DEFAULT 'load'::"public"."performance_test_type",
    "status" "public"."performance_test_status" DEFAULT 'pending'::"public"."performance_test_status",
    "configuration" "jsonb" DEFAULT '{}'::"jsonb",
    "script" "text",
    "virtual_users" integer DEFAULT 100,
    "duration_seconds" integer DEFAULT 300,
    "ramp_up_seconds" integer DEFAULT 60,
    "thresholds" "jsonb" DEFAULT '{}'::"jsonb",
    "metrics" "jsonb" DEFAULT '{}'::"jsonb",
    "summary" "jsonb" DEFAULT '{}'::"jsonb",
    "started_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."performance_tests" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" character varying(255) NOT NULL,
    "full_name" character varying(255) NOT NULL,
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."projects" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "key" character varying(20) NOT NULL,
    "name" character varying(255) NOT NULL,
    "description" "text",
    "status" character varying(50) DEFAULT 'active'::character varying,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."projects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."releases" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "version_name" character varying(100) NOT NULL,
    "start_date" "date",
    "release_date" "date",
    "status" character varying(50) DEFAULT 'planning'::character varying,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "description" "text",
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."releases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."requirements" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "req_key" character varying(30) NOT NULL,
    "title" character varying(255) NOT NULL,
    "description" "text",
    "priority" "public"."req_priority" DEFAULT 'medium'::"public"."req_priority",
    "status" "public"."req_status" DEFAULT 'draft'::"public"."req_status",
    "type" "public"."req_type" DEFAULT 'functional'::"public"."req_type",
    "version" integer DEFAULT 1,
    "owner_id" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."requirements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_case_requirements" (
    "test_case_id" "uuid" NOT NULL,
    "requirement_id" "uuid" NOT NULL
);


ALTER TABLE "public"."test_case_requirements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_case_steps" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "test_case_id" "uuid" NOT NULL,
    "step_number" integer NOT NULL,
    "action" "text" NOT NULL,
    "expected_result" "text" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "status" "text" DEFAULT 'not_run'::"text",
    "comment" "text" DEFAULT ''::"text"
);


ALTER TABLE "public"."test_case_steps" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_cases" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "case_key" character varying(30) NOT NULL,
    "title" character varying(255) NOT NULL,
    "description" "text",
    "preconditions" "text",
    "priority" "public"."test_priority" DEFAULT 'medium'::"public"."test_priority",
    "test_type" "public"."test_type" DEFAULT 'functional'::"public"."test_type",
    "category" character varying(100) DEFAULT 'General'::character varying,
    "automation_status" "public"."automation_status" DEFAULT 'manual'::"public"."automation_status",
    "tags" "text"[],
    "author_id" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "estimate_minutes" integer,
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "comment" "text" DEFAULT ''::"text",
    "deleted_at" timestamp with time zone,
    CONSTRAINT "test_cases_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'in_review'::"text", 'ready'::"text", 'approved'::"text", 'archived'::"text"])))
);


ALTER TABLE "public"."test_cases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_execution_steps" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "test_execution_id" "uuid" NOT NULL,
    "test_case_step_id" "uuid",
    "step_number" integer DEFAULT 1 NOT NULL,
    "action" "text" DEFAULT ''::"text" NOT NULL,
    "expected_result" "text" DEFAULT ''::"text" NOT NULL,
    "status" "text" DEFAULT 'not_run'::"text" NOT NULL,
    "actual_result" "text",
    "comments" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone,
    CONSTRAINT "test_execution_steps_status_check" CHECK (("status" = ANY (ARRAY['not_run'::"text", 'passed'::"text", 'failed'::"text", 'blocked'::"text", 'retest'::"text", 'not_applicable'::"text"])))
);


ALTER TABLE "public"."test_execution_steps" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_executions" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "test_run_id" "uuid" NOT NULL,
    "test_case_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "tester_id" "uuid",
    "status" "public"."execution_status" DEFAULT 'not_run'::"public"."execution_status",
    "actual_result" "text",
    "comments" "text",
    "executed_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."test_executions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_plans" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "title" character varying(255) NOT NULL,
    "scope" "text",
    "release_id" "uuid",
    "start_date" "date",
    "end_date" "date",
    "status" character varying(50) DEFAULT 'draft'::character varying,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."test_plans" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_runs" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "test_plan_id" "uuid",
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "assigned_to" "uuid",
    "status" character varying(50) DEFAULT 'in_progress'::character varying,
    "started_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "completed_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "description" "text",
    "configuration" "text",
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."test_runs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_suite_cases" (
    "test_suite_id" "uuid" NOT NULL,
    "test_case_id" "uuid" NOT NULL
);


ALTER TABLE "public"."test_suite_cases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."test_suites" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "test_plan_id" "uuid",
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "description" "text",
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "project_id" "uuid",
    "sort_order" integer DEFAULT 0,
    "deleted_at" timestamp with time zone
);


ALTER TABLE "public"."test_suites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_2fa" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "secret" "text",
    "is_enabled" boolean DEFAULT false NOT NULL,
    "recovery_codes" "text"[] DEFAULT '{}'::"text"[],
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."user_2fa" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."visual_baselines" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "visual_project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "url" character varying(500) NOT NULL,
    "selector" character varying(500),
    "browser" character varying(50) NOT NULL,
    "viewport_width" integer NOT NULL,
    "viewport_height" integer NOT NULL,
    "screenshot_url" "text",
    "screenshot_hash" character varying(64),
    "status" "public"."visual_baseline_status" DEFAULT 'active'::"public"."visual_baseline_status",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."visual_baselines" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."visual_test_projects" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255) NOT NULL,
    "description" "text",
    "browsers" "jsonb" DEFAULT '["chromium"]'::"jsonb",
    "viewports" "jsonb" DEFAULT '[{"width": 1280, "height": 720}]'::"jsonb",
    "threshold" numeric(5,4) DEFAULT 0.01,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."visual_test_projects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."visual_test_results" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "run_id" "uuid" NOT NULL,
    "baseline_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "status" "public"."visual_test_status" DEFAULT 'pending'::"public"."visual_test_status",
    "diff_percentage" numeric(5,4),
    "diff_pixels" integer,
    "total_pixels" integer,
    "actual_screenshot_url" "text",
    "diff_screenshot_url" "text",
    "browser" character varying(50),
    "viewport_width" integer,
    "viewport_height" integer,
    "error_message" "text",
    "executed_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."visual_test_results" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."visual_test_runs" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "visual_project_id" "uuid" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" character varying(255),
    "status" "public"."visual_test_status" DEFAULT 'pending'::"public"."visual_test_status",
    "branch" character varying(100),
    "commit_sha" character varying(64),
    "started_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "summary" "jsonb" DEFAULT '{}'::"jsonb",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."visual_test_runs" OWNER TO "postgres";


ALTER TABLE ONLY "public"."api_key_audit_log"
    ADD CONSTRAINT "api_key_audit_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_keys"
    ADD CONSTRAINT "api_keys_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_test_cases"
    ADD CONSTRAINT "api_test_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_test_collections"
    ADD CONSTRAINT "api_test_collections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_test_results"
    ADD CONSTRAINT "api_test_results_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_test_runs"
    ADD CONSTRAINT "api_test_runs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."comments"
    ADD CONSTRAINT "comments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_project_id_defect_key_key" UNIQUE ("project_id", "defect_key");



ALTER TABLE ONLY "public"."execution_steps"
    ADD CONSTRAINT "execution_steps_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."execution_steps"
    ADD CONSTRAINT "execution_steps_unique_execution_step" UNIQUE ("test_execution_id", "step_number");



ALTER TABLE ONLY "public"."milestones"
    ADD CONSTRAINT "milestones_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_organization_id_user_id_key" UNIQUE ("organization_id", "user_id");



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."performance_test_results"
    ADD CONSTRAINT "performance_test_results_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."performance_tests"
    ADD CONSTRAINT "performance_tests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_organization_id_key_key" UNIQUE ("organization_id", "key");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."releases"
    ADD CONSTRAINT "releases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."requirements"
    ADD CONSTRAINT "requirements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."requirements"
    ADD CONSTRAINT "requirements_project_id_req_key_key" UNIQUE ("project_id", "req_key");



ALTER TABLE ONLY "public"."test_case_requirements"
    ADD CONSTRAINT "test_case_requirements_pkey" PRIMARY KEY ("test_case_id", "requirement_id");



ALTER TABLE ONLY "public"."test_case_steps"
    ADD CONSTRAINT "test_case_steps_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."test_cases"
    ADD CONSTRAINT "test_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."test_cases"
    ADD CONSTRAINT "test_cases_project_id_case_key_key" UNIQUE ("project_id", "case_key");



ALTER TABLE ONLY "public"."test_execution_steps"
    ADD CONSTRAINT "test_execution_steps_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."test_execution_steps"
    ADD CONSTRAINT "test_execution_steps_test_execution_id_step_number_key" UNIQUE ("test_execution_id", "step_number");



ALTER TABLE ONLY "public"."test_executions"
    ADD CONSTRAINT "test_executions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."test_plans"
    ADD CONSTRAINT "test_plans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."test_runs"
    ADD CONSTRAINT "test_runs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."test_suite_cases"
    ADD CONSTRAINT "test_suite_cases_pkey" PRIMARY KEY ("test_suite_id", "test_case_id");



ALTER TABLE ONLY "public"."test_suites"
    ADD CONSTRAINT "test_suites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_2fa"
    ADD CONSTRAINT "user_2fa_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_2fa"
    ADD CONSTRAINT "user_2fa_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."visual_baselines"
    ADD CONSTRAINT "visual_baselines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."visual_test_projects"
    ADD CONSTRAINT "visual_test_projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."visual_test_results"
    ADD CONSTRAINT "visual_test_results_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."visual_test_runs"
    ADD CONSTRAINT "visual_test_runs_pkey" PRIMARY KEY ("id");



CREATE INDEX "api_keys_hash_idx" ON "public"."api_keys" USING "btree" ("key_hash");



CREATE INDEX "api_keys_org_idx" ON "public"."api_keys" USING "btree" ("organization_id");



CREATE INDEX "audit_logs_org_created_idx" ON "public"."audit_logs" USING "btree" ("organization_id", "created_at" DESC);



CREATE INDEX "defects_deleted_at_idx" ON "public"."defects" USING "btree" ("deleted_at");



CREATE INDEX "idx_api_test_cases_collection" ON "public"."api_test_cases" USING "btree" ("collection_id");



CREATE INDEX "idx_api_test_collections_project" ON "public"."api_test_collections" USING "btree" ("project_id");



CREATE INDEX "idx_api_test_results_run" ON "public"."api_test_results" USING "btree" ("run_id");



CREATE INDEX "idx_api_test_runs_collection" ON "public"."api_test_runs" USING "btree" ("collection_id");



CREATE INDEX "idx_comments_entity" ON "public"."comments" USING "btree" ("entity_type", "entity_id", "created_at" DESC);



CREATE INDEX "idx_defects_project_status" ON "public"."defects" USING "btree" ("project_id", "status");



CREATE INDEX "idx_performance_test_results_test" ON "public"."performance_test_results" USING "btree" ("performance_test_id");



CREATE INDEX "idx_performance_test_results_timestamp" ON "public"."performance_test_results" USING "btree" ("timestamp");



CREATE INDEX "idx_performance_tests_org" ON "public"."performance_tests" USING "btree" ("organization_id");



CREATE INDEX "idx_performance_tests_project" ON "public"."performance_tests" USING "btree" ("project_id");



CREATE INDEX "idx_test_cases_project" ON "public"."test_cases" USING "btree" ("project_id");



CREATE INDEX "idx_test_executions_case" ON "public"."test_executions" USING "btree" ("test_case_id");



CREATE INDEX "idx_test_executions_run_status" ON "public"."test_executions" USING "btree" ("test_run_id", "status");



CREATE INDEX "idx_test_runs_project" ON "public"."test_runs" USING "btree" ("project_id");



CREATE INDEX "idx_test_suite_cases_case" ON "public"."test_suite_cases" USING "btree" ("test_case_id");



CREATE INDEX "idx_test_suite_cases_suite" ON "public"."test_suite_cases" USING "btree" ("test_suite_id");



CREATE INDEX "idx_test_suites_deleted_at" ON "public"."test_suites" USING "btree" ("deleted_at");



CREATE INDEX "idx_test_suites_project" ON "public"."test_suites" USING "btree" ("project_id");



CREATE INDEX "idx_visual_baselines_project" ON "public"."visual_baselines" USING "btree" ("visual_project_id");



CREATE INDEX "idx_visual_test_projects_project" ON "public"."visual_test_projects" USING "btree" ("project_id");



CREATE INDEX "idx_visual_test_results_run" ON "public"."visual_test_results" USING "btree" ("run_id");



CREATE INDEX "idx_visual_test_runs_project" ON "public"."visual_test_runs" USING "btree" ("visual_project_id");



CREATE INDEX "projects_deleted_at_idx" ON "public"."projects" USING "btree" ("deleted_at");



CREATE INDEX "releases_deleted_at_idx" ON "public"."releases" USING "btree" ("deleted_at");



CREATE INDEX "requirements_deleted_at_idx" ON "public"."requirements" USING "btree" ("deleted_at");



CREATE INDEX "test_cases_deleted_at_idx" ON "public"."test_cases" USING "btree" ("deleted_at");



CREATE INDEX "test_plans_deleted_at_idx" ON "public"."test_plans" USING "btree" ("deleted_at");



CREATE INDEX "test_runs_deleted_at_idx" ON "public"."test_runs" USING "btree" ("deleted_at");



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."defects" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."organizations" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."projects" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."releases" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."requirements" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."test_case_steps" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."test_cases" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."test_executions" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."test_plans" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."test_runs" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_updated_at_trigger" BEFORE UPDATE ON "public"."test_suites" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "update_api_test_cases_updated_at" BEFORE UPDATE ON "public"."api_test_cases" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_api_test_collections_updated_at" BEFORE UPDATE ON "public"."api_test_collections" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_performance_tests_updated_at" BEFORE UPDATE ON "public"."performance_tests" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_visual_baselines_updated_at" BEFORE UPDATE ON "public"."visual_baselines" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_visual_test_projects_updated_at" BEFORE UPDATE ON "public"."visual_test_projects" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "public"."api_keys"
    ADD CONSTRAINT "api_keys_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."api_keys"
    ADD CONSTRAINT "api_keys_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_cases"
    ADD CONSTRAINT "api_test_cases_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."api_test_collections"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_cases"
    ADD CONSTRAINT "api_test_cases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_collections"
    ADD CONSTRAINT "api_test_collections_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."api_test_collections"
    ADD CONSTRAINT "api_test_collections_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_collections"
    ADD CONSTRAINT "api_test_collections_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_results"
    ADD CONSTRAINT "api_test_results_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_results"
    ADD CONSTRAINT "api_test_results_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "public"."api_test_runs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_results"
    ADD CONSTRAINT "api_test_results_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "public"."api_test_cases"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_runs"
    ADD CONSTRAINT "api_test_runs_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."api_test_collections"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_test_runs"
    ADD CONSTRAINT "api_test_runs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."api_test_runs"
    ADD CONSTRAINT "api_test_runs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "public"."test_cases"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."defects"
    ADD CONSTRAINT "defects_test_execution_id_fkey" FOREIGN KEY ("test_execution_id") REFERENCES "public"."test_executions"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."execution_steps"
    ADD CONSTRAINT "execution_steps_test_execution_id_fkey" FOREIGN KEY ("test_execution_id") REFERENCES "public"."test_executions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."milestones"
    ADD CONSTRAINT "milestones_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."milestones"
    ADD CONSTRAINT "milestones_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."performance_test_results"
    ADD CONSTRAINT "performance_test_results_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."performance_test_results"
    ADD CONSTRAINT "performance_test_results_performance_test_id_fkey" FOREIGN KEY ("performance_test_id") REFERENCES "public"."performance_tests"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."performance_tests"
    ADD CONSTRAINT "performance_tests_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."performance_tests"
    ADD CONSTRAINT "performance_tests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."performance_tests"
    ADD CONSTRAINT "performance_tests_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."releases"
    ADD CONSTRAINT "releases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."releases"
    ADD CONSTRAINT "releases_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."requirements"
    ADD CONSTRAINT "requirements_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."requirements"
    ADD CONSTRAINT "requirements_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."requirements"
    ADD CONSTRAINT "requirements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_case_requirements"
    ADD CONSTRAINT "test_case_requirements_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_case_requirements"
    ADD CONSTRAINT "test_case_requirements_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "public"."test_cases"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_case_steps"
    ADD CONSTRAINT "test_case_steps_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "public"."test_cases"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_cases"
    ADD CONSTRAINT "test_cases_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."test_cases"
    ADD CONSTRAINT "test_cases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_cases"
    ADD CONSTRAINT "test_cases_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_execution_steps"
    ADD CONSTRAINT "test_execution_steps_test_case_step_id_fkey" FOREIGN KEY ("test_case_step_id") REFERENCES "public"."test_case_steps"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."test_execution_steps"
    ADD CONSTRAINT "test_execution_steps_test_execution_id_fkey" FOREIGN KEY ("test_execution_id") REFERENCES "public"."test_executions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_executions"
    ADD CONSTRAINT "test_executions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_executions"
    ADD CONSTRAINT "test_executions_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "public"."test_cases"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_executions"
    ADD CONSTRAINT "test_executions_test_run_id_fkey" FOREIGN KEY ("test_run_id") REFERENCES "public"."test_runs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_executions"
    ADD CONSTRAINT "test_executions_tester_id_fkey" FOREIGN KEY ("tester_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."test_plans"
    ADD CONSTRAINT "test_plans_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_plans"
    ADD CONSTRAINT "test_plans_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_plans"
    ADD CONSTRAINT "test_plans_release_id_fkey" FOREIGN KEY ("release_id") REFERENCES "public"."releases"("id");



ALTER TABLE ONLY "public"."test_runs"
    ADD CONSTRAINT "test_runs_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."test_runs"
    ADD CONSTRAINT "test_runs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_runs"
    ADD CONSTRAINT "test_runs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_runs"
    ADD CONSTRAINT "test_runs_test_plan_id_fkey" FOREIGN KEY ("test_plan_id") REFERENCES "public"."test_plans"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."test_suite_cases"
    ADD CONSTRAINT "test_suite_cases_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "public"."test_cases"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_suite_cases"
    ADD CONSTRAINT "test_suite_cases_test_suite_id_fkey" FOREIGN KEY ("test_suite_id") REFERENCES "public"."test_suites"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_suites"
    ADD CONSTRAINT "test_suites_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_suites"
    ADD CONSTRAINT "test_suites_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."test_suites"
    ADD CONSTRAINT "test_suites_test_plan_id_fkey" FOREIGN KEY ("test_plan_id") REFERENCES "public"."test_plans"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_2fa"
    ADD CONSTRAINT "user_2fa_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_baselines"
    ADD CONSTRAINT "visual_baselines_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_baselines"
    ADD CONSTRAINT "visual_baselines_visual_project_id_fkey" FOREIGN KEY ("visual_project_id") REFERENCES "public"."visual_test_projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_projects"
    ADD CONSTRAINT "visual_test_projects_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."visual_test_projects"
    ADD CONSTRAINT "visual_test_projects_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_projects"
    ADD CONSTRAINT "visual_test_projects_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_results"
    ADD CONSTRAINT "visual_test_results_baseline_id_fkey" FOREIGN KEY ("baseline_id") REFERENCES "public"."visual_baselines"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_results"
    ADD CONSTRAINT "visual_test_results_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_results"
    ADD CONSTRAINT "visual_test_results_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "public"."visual_test_runs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_runs"
    ADD CONSTRAINT "visual_test_runs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."visual_test_runs"
    ADD CONSTRAINT "visual_test_runs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visual_test_runs"
    ADD CONSTRAINT "visual_test_runs_visual_project_id_fkey" FOREIGN KEY ("visual_project_id") REFERENCES "public"."visual_test_projects"("id") ON DELETE CASCADE;



CREATE POLICY "Users can delete own 2FA" ON "public"."user_2fa" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own 2FA" ON "public"."user_2fa" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can read own 2FA" ON "public"."user_2fa" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own 2FA" ON "public"."user_2fa" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own 2FA" ON "public"."user_2fa" FOR SELECT USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."api_key_audit_log" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."api_keys" ENABLE ROW LEVEL SECURITY;


drop policy if exists "Members can read org api keys" on public.api_keys;
drop policy if exists "Org Admin can create api keys" on public.api_keys;
drop policy if exists "Org Admin can delete api keys" on public.api_keys;
drop policy if exists "Org Admin can update api keys" on public.api_keys;
drop policy if exists "api_keys_insert_own" on public.api_keys;
drop policy if exists "api_keys_select_own" on public.api_keys;
drop policy if exists "api_keys_update_own" on public.api_keys;
drop policy if exists "api_keys_select_org_admin" on public.api_keys;
drop policy if exists "api_keys_insert_org_admin" on public.api_keys;
drop policy if exists "api_keys_update_org_admin" on public.api_keys;
drop policy if exists "api_keys_delete_org_admin" on public.api_keys;

create policy "api_keys_select_org_admin"
on public.api_keys
for select
to authenticated
using (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

create policy "api_keys_insert_org_admin"
on public.api_keys
for insert
to authenticated
with check (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
  and created_by = auth.uid()
  and (user_id is null or user_id = auth.uid())
  and length(trim(name)) between 1 and 100
  and key_hash ~ '^[a-f0-9]{64}$'
  and key_prefix like 'qa\_%' escape '\'
  and is_active = true
  and revoked_at is null
  and coalesce(status, 'active') = 'active'
  and (expires_at is null or expires_at > now())
  and cardinality(scopes) > 0
  and scopes <@ array[
    'runs:read',
    'runs:write',
    'suites:read',
    'suites:write',
    'cases:read',
    'cases:write'
  ]::text[]
);

create policy "api_keys_update_org_admin"
on public.api_keys
for update
to authenticated
using (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
)
with check (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

create policy "api_keys_delete_org_admin"
on public.api_keys
for delete
to authenticated
using (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

create or replace function public.prevent_api_key_identity_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if new.organization_id is distinct from old.organization_id
    or new.created_by is distinct from old.created_by
    or new.user_id is distinct from old.user_id
    or new.key_hash is distinct from old.key_hash
    or new.key_prefix is distinct from old.key_prefix
    or new.prefix is distinct from old.prefix
    or new.key_last4 is distinct from old.key_last4
    or new.last_4 is distinct from old.last_4
    or new.scopes is distinct from old.scopes
    or new.expires_at is distinct from old.expires_at
    or new.created_at is distinct from old.created_at
  then
    raise exception 'API key identity fields are immutable'
      using errcode = '42501';
  end if;

  if old.revoked_at is not null
    and new.revoked_at is distinct from old.revoked_at
  then
    raise exception 'Revoked API keys cannot be resurrected'
      using errcode = '42501';
  end if;

  if coalesce(old.status, 'active') = 'revoked'
    and coalesce(new.status, 'active') <> 'revoked'
  then
    raise exception 'Revoked API keys cannot be resurrected'
      using errcode = '42501';
  end if;

  if coalesce(old.status, 'active') = 'grace'
    and coalesce(new.status, 'active') = 'active'
  then
    raise exception 'Grace API keys cannot return to active'
      using errcode = '42501';
  end if;

  if old.is_active = false and new.is_active = true then
    raise exception 'Inactive API keys cannot be reactivated'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_api_key_identity_change on public.api_keys;
create trigger prevent_api_key_identity_change
before update on public.api_keys
for each row
execute function public.prevent_api_key_identity_change();

revoke all on table public.api_keys from public, anon, authenticated;
grant select (
  id,
  organization_id,
  name,
  key_prefix,
  created_by,
  created_by_email,
  is_active,
  revoked_at,
  last_used_at,
  created_at,
  scopes,
  key_last4,
  expires_at,
  user_id,
  prefix,
  last_4,
  status,
  rotated_from_id,
  rotated_to_id,
  grace_ends_at
) on public.api_keys to authenticated;
grant insert, update, delete on public.api_keys to authenticated;
grant all on table public.api_keys to service_role;

revoke all on function public.prevent_api_key_identity_change() from public, anon;
grant execute on function public.prevent_api_key_identity_change()
  to authenticated, service_role;




ALTER TABLE "public"."api_test_cases" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "api_test_cases_isolation" ON "public"."api_test_cases" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."api_test_collections" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "api_test_collections_isolation" ON "public"."api_test_collections" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."api_test_results" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "api_test_results_isolation" ON "public"."api_test_results" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."api_test_runs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "api_test_runs_isolation" ON "public"."api_test_runs" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



CREATE POLICY "audit_insert_own" ON "public"."api_key_audit_log" FOR INSERT WITH CHECK (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."audit_logs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "audit_logs_insert_own_org" ON "public"."audit_logs" FOR INSERT WITH CHECK (("organization_id" IN ( SELECT "organization_members"."organization_id"
   FROM "public"."organization_members"
  WHERE ("organization_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "audit_logs_select_own_org" ON "public"."audit_logs" FOR SELECT USING (("organization_id" IN ( SELECT "organization_members"."organization_id"
   FROM "public"."organization_members"
  WHERE ("organization_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "audit_select_own" ON "public"."api_key_audit_log" FOR SELECT USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."comments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "comments_isolation" ON "public"."comments" USING (((("entity_type" = 'test_case'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."test_cases"
  WHERE (("test_cases"."id" = "comments"."entity_id") AND ("test_cases"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")))))) OR (("entity_type" = 'defect'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."defects"
  WHERE (("defects"."id" = "comments"."entity_id") AND ("defects"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")))))))) WITH CHECK (((("entity_type" = 'test_case'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."test_cases"
  WHERE (("test_cases"."id" = "comments"."entity_id") AND ("test_cases"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")))))) OR (("entity_type" = 'defect'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."defects"
  WHERE (("defects"."id" = "comments"."entity_id") AND ("defects"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))))))));



ALTER TABLE "public"."defects" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "defects_isolation" ON "public"."defects" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."execution_steps" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "execution_steps_isolation" ON "public"."execution_steps" USING (("test_execution_id" IN ( SELECT "test_executions"."id"
   FROM "public"."test_executions"
  WHERE ("test_executions"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))))) WITH CHECK (("test_execution_id" IN ( SELECT "test_executions"."id"
   FROM "public"."test_executions"
  WHERE ("test_executions"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")))));



ALTER TABLE "public"."milestones" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "milestones_isolation" ON "public"."milestones" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))) WITH CHECK (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



CREATE POLICY "org_isolation_policy" ON "public"."organizations" USING (("id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



CREATE POLICY "org_members_isolation" ON "public"."organization_members" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."organization_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."organizations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."performance_test_results" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "performance_test_results_isolation" ON "public"."performance_test_results" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."performance_tests" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "performance_tests_isolation" ON "public"."performance_tests" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_read_self" ON "public"."profiles" FOR SELECT USING (("id" = "auth"."uid"()));



CREATE POLICY "profiles_update_self" ON "public"."profiles" FOR UPDATE USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



ALTER TABLE "public"."projects" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "projects_isolation" ON "public"."projects" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."releases" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "releases_isolation" ON "public"."releases" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))) WITH CHECK (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."requirements" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "requirements_isolation" ON "public"."requirements" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."test_case_requirements" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_case_requirements_delete" ON "public"."test_case_requirements" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_requirements"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_case_requirements_insert" ON "public"."test_case_requirements" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_requirements"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_case_requirements_isolation" ON "public"."test_case_requirements" USING ((EXISTS ( SELECT 1
   FROM ("public"."requirements" "r"
     JOIN "public"."test_cases" "tc" ON (("tc"."project_id" = "r"."project_id")))
  WHERE (("r"."id" = "test_case_requirements"."requirement_id") AND ("tc"."id" = "test_case_requirements"."test_case_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."requirements" "r"
     JOIN "public"."test_cases" "tc" ON (("tc"."project_id" = "r"."project_id")))
  WHERE (("r"."id" = "test_case_requirements"."requirement_id") AND ("tc"."id" = "test_case_requirements"."test_case_id")))));



CREATE POLICY "test_case_requirements_select" ON "public"."test_case_requirements" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_requirements"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



ALTER TABLE "public"."test_case_steps" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_case_steps_delete" ON "public"."test_case_steps" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_steps"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_case_steps_insert" ON "public"."test_case_steps" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_steps"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_case_steps_isolation" ON "public"."test_case_steps" USING (("test_case_id" IN ( SELECT "test_cases"."id"
   FROM "public"."test_cases"
  WHERE ("test_cases"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))))) WITH CHECK (("test_case_id" IN ( SELECT "test_cases"."id"
   FROM "public"."test_cases"
  WHERE ("test_cases"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")))));



CREATE POLICY "test_case_steps_select" ON "public"."test_case_steps" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_steps"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_case_steps_update" ON "public"."test_case_steps" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_cases" "tc"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "tc"."organization_id")))
  WHERE (("tc"."id" = "test_case_steps"."test_case_id") AND ("om"."user_id" = "auth"."uid"())))));



ALTER TABLE "public"."test_cases" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_cases_isolation" ON "public"."test_cases" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."test_execution_steps" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_execution_steps_delete" ON "public"."test_execution_steps" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_executions" "te"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "te"."organization_id")))
  WHERE (("te"."id" = "test_execution_steps"."test_execution_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_execution_steps_insert" ON "public"."test_execution_steps" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."test_executions" "te"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "te"."organization_id")))
  WHERE (("te"."id" = "test_execution_steps"."test_execution_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_execution_steps_select" ON "public"."test_execution_steps" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_executions" "te"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "te"."organization_id")))
  WHERE (("te"."id" = "test_execution_steps"."test_execution_id") AND ("om"."user_id" = "auth"."uid"())))));



CREATE POLICY "test_execution_steps_update" ON "public"."test_execution_steps" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."test_executions" "te"
     JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "te"."organization_id")))
  WHERE (("te"."id" = "test_execution_steps"."test_execution_id") AND ("om"."user_id" = "auth"."uid"())))));



ALTER TABLE "public"."test_executions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_executions_isolation" ON "public"."test_executions" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."test_plans" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_plans_isolation" ON "public"."test_plans" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."test_runs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_runs_isolation" ON "public"."test_runs" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."test_suite_cases" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_suite_cases_isolation" ON "public"."test_suite_cases" USING ((EXISTS ( SELECT 1
   FROM "public"."test_suites" "s"
  WHERE (("s"."id" = "test_suite_cases"."test_suite_id") AND ("s"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."test_suites" "s"
  WHERE (("s"."id" = "test_suite_cases"."test_suite_id") AND ("s"."organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))))));



ALTER TABLE "public"."test_suites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "test_suites_isolation" ON "public"."test_suites" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids"))) WITH CHECK (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."user_2fa" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."visual_baselines" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "visual_baselines_isolation" ON "public"."visual_baselines" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."visual_test_projects" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "visual_test_projects_isolation" ON "public"."visual_test_projects" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."visual_test_results" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "visual_test_results_isolation" ON "public"."visual_test_results" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



ALTER TABLE "public"."visual_test_runs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "visual_test_runs_isolation" ON "public"."visual_test_runs" USING (("organization_id" IN ( SELECT "public"."get_user_organization_ids"("auth"."uid"()) AS "get_user_organization_ids")));



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_organization_ids"("user_uuid" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_organization_ids"("user_uuid" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_organization_ids"("user_uuid" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."sync_profile_from_auth_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."sync_profile_from_auth_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."sync_profile_from_auth_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON TABLE "public"."api_key_audit_log" TO "anon";
GRANT ALL ON TABLE "public"."api_key_audit_log" TO "authenticated";
GRANT ALL ON TABLE "public"."api_key_audit_log" TO "service_role";



-- api_keys grants are defined with the QMP-AUDIT-001 policies above.



GRANT ALL ON TABLE "public"."api_test_cases" TO "anon";
GRANT ALL ON TABLE "public"."api_test_cases" TO "authenticated";
GRANT ALL ON TABLE "public"."api_test_cases" TO "service_role";



GRANT ALL ON TABLE "public"."api_test_collections" TO "anon";
GRANT ALL ON TABLE "public"."api_test_collections" TO "authenticated";
GRANT ALL ON TABLE "public"."api_test_collections" TO "service_role";



GRANT ALL ON TABLE "public"."api_test_results" TO "anon";
GRANT ALL ON TABLE "public"."api_test_results" TO "authenticated";
GRANT ALL ON TABLE "public"."api_test_results" TO "service_role";



GRANT ALL ON TABLE "public"."api_test_runs" TO "anon";
GRANT ALL ON TABLE "public"."api_test_runs" TO "authenticated";
GRANT ALL ON TABLE "public"."api_test_runs" TO "service_role";



GRANT ALL ON TABLE "public"."audit_logs" TO "anon";
GRANT ALL ON TABLE "public"."audit_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."audit_logs" TO "service_role";



GRANT ALL ON TABLE "public"."comments" TO "anon";
GRANT ALL ON TABLE "public"."comments" TO "authenticated";
GRANT ALL ON TABLE "public"."comments" TO "service_role";



GRANT ALL ON TABLE "public"."defects" TO "anon";
GRANT ALL ON TABLE "public"."defects" TO "authenticated";
GRANT ALL ON TABLE "public"."defects" TO "service_role";



GRANT ALL ON TABLE "public"."execution_steps" TO "anon";
GRANT ALL ON TABLE "public"."execution_steps" TO "authenticated";
GRANT ALL ON TABLE "public"."execution_steps" TO "service_role";



GRANT ALL ON TABLE "public"."milestones" TO "anon";
GRANT ALL ON TABLE "public"."milestones" TO "authenticated";
GRANT ALL ON TABLE "public"."milestones" TO "service_role";



GRANT ALL ON TABLE "public"."organization_members" TO "anon";
GRANT ALL ON TABLE "public"."organization_members" TO "authenticated";
GRANT ALL ON TABLE "public"."organization_members" TO "service_role";



GRANT ALL ON TABLE "public"."organizations" TO "anon";
GRANT ALL ON TABLE "public"."organizations" TO "authenticated";
GRANT ALL ON TABLE "public"."organizations" TO "service_role";



GRANT ALL ON TABLE "public"."performance_test_results" TO "anon";
GRANT ALL ON TABLE "public"."performance_test_results" TO "authenticated";
GRANT ALL ON TABLE "public"."performance_test_results" TO "service_role";



GRANT ALL ON TABLE "public"."performance_tests" TO "anon";
GRANT ALL ON TABLE "public"."performance_tests" TO "authenticated";
GRANT ALL ON TABLE "public"."performance_tests" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."projects" TO "anon";
GRANT ALL ON TABLE "public"."projects" TO "authenticated";
GRANT ALL ON TABLE "public"."projects" TO "service_role";



GRANT ALL ON TABLE "public"."releases" TO "anon";
GRANT ALL ON TABLE "public"."releases" TO "authenticated";
GRANT ALL ON TABLE "public"."releases" TO "service_role";



GRANT ALL ON TABLE "public"."requirements" TO "anon";
GRANT ALL ON TABLE "public"."requirements" TO "authenticated";
GRANT ALL ON TABLE "public"."requirements" TO "service_role";



GRANT ALL ON TABLE "public"."test_case_requirements" TO "anon";
GRANT ALL ON TABLE "public"."test_case_requirements" TO "authenticated";
GRANT ALL ON TABLE "public"."test_case_requirements" TO "service_role";



GRANT ALL ON TABLE "public"."test_case_steps" TO "anon";
GRANT ALL ON TABLE "public"."test_case_steps" TO "authenticated";
GRANT ALL ON TABLE "public"."test_case_steps" TO "service_role";



GRANT ALL ON TABLE "public"."test_cases" TO "anon";
GRANT ALL ON TABLE "public"."test_cases" TO "authenticated";
GRANT ALL ON TABLE "public"."test_cases" TO "service_role";



GRANT ALL ON TABLE "public"."test_execution_steps" TO "anon";
GRANT ALL ON TABLE "public"."test_execution_steps" TO "authenticated";
GRANT ALL ON TABLE "public"."test_execution_steps" TO "service_role";



GRANT ALL ON TABLE "public"."test_executions" TO "anon";
GRANT ALL ON TABLE "public"."test_executions" TO "authenticated";
GRANT ALL ON TABLE "public"."test_executions" TO "service_role";



GRANT ALL ON TABLE "public"."test_plans" TO "anon";
GRANT ALL ON TABLE "public"."test_plans" TO "authenticated";
GRANT ALL ON TABLE "public"."test_plans" TO "service_role";



GRANT ALL ON TABLE "public"."test_runs" TO "anon";
GRANT ALL ON TABLE "public"."test_runs" TO "authenticated";
GRANT ALL ON TABLE "public"."test_runs" TO "service_role";



GRANT ALL ON TABLE "public"."test_suite_cases" TO "anon";
GRANT ALL ON TABLE "public"."test_suite_cases" TO "authenticated";
GRANT ALL ON TABLE "public"."test_suite_cases" TO "service_role";



GRANT ALL ON TABLE "public"."test_suites" TO "anon";
GRANT ALL ON TABLE "public"."test_suites" TO "authenticated";
GRANT ALL ON TABLE "public"."test_suites" TO "service_role";



GRANT ALL ON TABLE "public"."user_2fa" TO "anon";
GRANT ALL ON TABLE "public"."user_2fa" TO "authenticated";
GRANT ALL ON TABLE "public"."user_2fa" TO "service_role";



GRANT ALL ON TABLE "public"."visual_baselines" TO "anon";
GRANT ALL ON TABLE "public"."visual_baselines" TO "authenticated";
GRANT ALL ON TABLE "public"."visual_baselines" TO "service_role";



GRANT ALL ON TABLE "public"."visual_test_projects" TO "anon";
GRANT ALL ON TABLE "public"."visual_test_projects" TO "authenticated";
GRANT ALL ON TABLE "public"."visual_test_projects" TO "service_role";



GRANT ALL ON TABLE "public"."visual_test_results" TO "anon";
GRANT ALL ON TABLE "public"."visual_test_results" TO "authenticated";
GRANT ALL ON TABLE "public"."visual_test_results" TO "service_role";



GRANT ALL ON TABLE "public"."visual_test_runs" TO "anon";
GRANT ALL ON TABLE "public"."visual_test_runs" TO "authenticated";
GRANT ALL ON TABLE "public"."visual_test_runs" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";








-- Added manually 2026-12-17: trigger on auth.users is not included
-- in a public-schema dump. Captured from production: AFTER INSERT OR
-- UPDATE, no update column list. Prod has no storage buckets and no
-- realtime publication tables.
CREATE OR REPLACE TRIGGER "sync_profile_from_auth_user"
  AFTER INSERT OR UPDATE ON "auth"."users"
  FOR EACH ROW EXECUTE FUNCTION "public"."sync_profile_from_auth_user"();
