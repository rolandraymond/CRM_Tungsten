-- PR #6: native adaptation for an ALREADY INITIALIZED crm_tungsten database.
-- Run with psql --single-transaction --set ON_ERROR_STOP=1 using an authorized
-- migration administrator. Never connect the API runtime as the database owner.
-- All DDL and migration bookkeeping roll back together if any statement fails.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
SELECT pg_advisory_xact_lock(hashtextextended('crm-tungsten-native-setup-v1', 0));

DO $guard$
BEGIN
  IF current_database() <> 'crm_tungsten' OR
     (SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database()) <> 'crm_tungsten_owner' THEN
    RAISE EXCEPTION 'Wrong target database or database owner';
  END IF;
  IF to_regclass('private.native_sessions') IS NULL OR
     to_regclass('public.crm_contacts') IS NULL OR
     to_regclass('public.crm_workspace_members') IS NULL OR
     to_regclass('supabase_migrations.schema_migrations') IS NULL THEN
    RAISE EXCEPTION 'Initialized native CRM schema required; do not run setup again';
  END IF;
  IF to_regprocedure('private.validate_crm_member_role_and_type()') IS NULL OR
     to_regprocedure('private.validate_crm_record_ownership(uuid,uuid,text)') IS NULL OR
     to_regprocedure('private.validate_crm_ownership_transfer()') IS NULL OR
     to_regprocedure('private.is_crm_workspace_admin_or_owner(uuid,uuid)') IS NULL THEN
    RAISE EXCEPTION 'Expected native CRM functions are missing';
  END IF;
  IF NOT EXISTS (
    SELECT FROM pg_constraint c
    WHERE c.conrelid = 'public.crm_contacts'::regclass
      AND c.conname = 'crm_contacts_lead_status_check' AND c.contype = 'c'
      AND c.conkey = ARRAY[(SELECT attnum FROM pg_attribute
        WHERE attrelid = c.conrelid AND attname = 'lead_status' AND NOT attisdropped)]
  ) THEN
    RAISE EXCEPTION 'Expected lead_status check constraint is missing or different; inspect schema';
  END IF;
END;
$guard$;

SET LOCAL ROLE crm_tungsten_owner;
SET LOCAL search_path = pg_catalog, public, extensions;

-- Keep the original internal role restrictions. Allow the PR's five company
-- roles to own records, and keep owner authority scoped to their workspace.
create or replace function private.is_crm_workspace_admin_or_owner(p_workspace_id uuid, p_user_id uuid default auth.uid())
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_ws_type text;
  v_is_active boolean;
  v_role text;
begin
  select workspace_type, is_active into v_ws_type, v_is_active
  from public.crm_workspaces
  where id = p_workspace_id;

  if v_ws_type is null then
    return false;
  end if;

  if v_ws_type = 'tungsten_internal' then
    if (select exists(select 1 from private.platform_admins where user_id = p_user_id)) then
      return true;
    end if;
    v_role := private.get_crm_user_role(p_workspace_id, p_user_id);
    return (v_role = 'owner' and v_is_active is true);
  end if;

  -- For client company workspaces, deactivation blocks local company administration
  if v_is_active is not true then
    return false;
  end if;

  v_role := private.get_crm_user_role(p_workspace_id, p_user_id);
  return (v_role in ('company_owner', 'company_manager', 'owner'));
end;
$$;

create or replace function private.validate_crm_record_ownership(
  p_workspace_id uuid,
  p_owner_id uuid,
  p_field_name text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ws_type text;
  v_target_role text;
  v_is_active boolean;
begin
  if p_owner_id is null then
    return;
  end if;

  select workspace_type into v_ws_type
  from public.crm_workspaces
  where id = p_workspace_id;

  if v_ws_type is null then
    raise exception 'WORKSPACE_NOT_FOUND: Workspace does not exist.' using errcode = '23503';
  end if;

  select role, is_active into v_target_role, v_is_active
  from public.crm_workspace_members
  where workspace_id = p_workspace_id
    and user_id = p_owner_id;

  if v_target_role is null or v_is_active is not true then
    raise exception 'INVALID_OWNER: % must belong to an active member in the same workspace.', p_field_name using errcode = '23503';
  end if;

  if v_ws_type = 'tungsten_internal' and v_target_role not in ('owner', 'manager', 'sales') then
    raise exception 'INVALID_ROLE: % role is not permitted in Tungsten Internal workspace.', p_field_name using errcode = '22023';
  end if;

  if v_ws_type = 'client_company' and v_target_role not in ('company_owner', 'company_manager', 'owner', 'manager', 'sales') then
    raise exception 'INVALID_ROLE: % role is not permitted in Company workspace.', p_field_name using errcode = '22023';
  end if;
end;
$$;

create or replace function private.validate_crm_member_role_and_type()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_ws_type text;
begin
  select workspace_type into v_ws_type
  from public.crm_workspaces
  where id = new.workspace_id;

  if v_ws_type is null then
    raise exception 'WORKSPACE_NOT_FOUND' using errcode = '23503';
  end if;

  if v_ws_type = 'tungsten_internal' and new.role not in ('owner', 'manager', 'sales') then
    raise exception 'INVALID_ROLE: Tungsten Internal workspace only allows owner, manager, or sales.' using errcode = '22023';
  end if;

  if v_ws_type = 'client_company' and new.role not in ('company_owner', 'company_manager', 'owner', 'manager', 'sales') then
    raise exception 'INVALID_ROLE: Company workspaces only allow company_owner, company_manager, owner, manager, or sales.' using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function private.validate_crm_ownership_transfer()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_caller_role text;
  v_old_owner uuid;
  v_new_owner uuid;
  v_is_owner boolean;
  v_ws_type text;
  v_target_role text;
begin
  if tg_table_name = 'crm_contacts' then
    v_old_owner := old.contact_owner_id;
    v_new_owner := new.contact_owner_id;
  elsif tg_table_name = 'crm_deals' then
    v_old_owner := old.deal_owner_id;
    v_new_owner := new.deal_owner_id;
  elsif tg_table_name = 'crm_companies' then
    v_old_owner := old.company_owner_id;
    v_new_owner := new.company_owner_id;
  end if;

  if v_old_owner is distinct from v_new_owner then
    select workspace_type into v_ws_type from public.crm_workspaces where id = new.workspace_id;

    select role into v_target_role
    from public.crm_workspace_members
    where workspace_id = new.workspace_id and user_id = v_new_owner and is_active = true;

    if v_target_role is null then
      raise exception 'INVALID_TARGET: Target owner must be an active member in this workspace.' using errcode = '23503';
    end if;

    if v_ws_type = 'tungsten_internal' and v_target_role not in ('owner', 'manager', 'sales') then
      raise exception 'INVALID_ROLE: Target owner has invalid role for Tungsten Internal workspace.' using errcode = '22023';
    end if;

    if v_ws_type = 'client_company' and v_target_role not in ('company_owner', 'company_manager', 'owner', 'manager', 'sales') then
      raise exception 'INVALID_ROLE: Target owner has invalid role for Company workspace.' using errcode = '22023';
    end if;

    v_is_owner := private.is_crm_workspace_admin_or_owner(new.workspace_id, auth.uid());
    if v_is_owner then
      return new;
    end if;

    v_caller_role := private.get_crm_user_role(new.workspace_id, auth.uid());

    if v_caller_role = 'sales' then
      raise exception 'PERMISSION_DENIED: Sales representatives cannot transfer record ownership.' using errcode = '42501';
    end if;

    if v_caller_role = 'manager' then
      if not (
        (v_old_owner = auth.uid() or private.is_sales_under_manager(new.workspace_id, v_old_owner, auth.uid()))
        and (v_new_owner = auth.uid() or private.is_sales_under_manager(new.workspace_id, v_new_owner, auth.uid()))
      ) then
        raise exception 'PERMISSION_DENIED: Managers can only transfer records between members of their own managed team.' using errcode = '42501';
      end if;
      return new;
    end if;

    raise exception 'PERMISSION_DENIED: Unauthorized ownership transfer.' using errcode = '42501';
  end if;

  return new;
end;
$$;

-- Keep the existing imported migration ledger; no Supabase service is needed.
-- The new check is validated against existing rows before the transaction commits.
ALTER TABLE public.crm_contacts DROP CONSTRAINT crm_contacts_lead_status_check;
ALTER TABLE public.crm_contacts ADD CONSTRAINT crm_contacts_lead_status_check
  CHECK (lead_status IN ('جديد', 'قيد المتابعة', 'عقد', 'تم الفوز', 'عميل', 'خاسر'));

-- Preserve missing contact and appointment information rather than creating
-- fictitious phone numbers or marking a non-existent meeting as booked.
-- Existing rows and their historical values remain unchanged.
ALTER TABLE public.crm_contacts
  ALTER COLUMN phone_number DROP NOT NULL,
  ALTER COLUMN meeting_status DROP NOT NULL,
  ALTER COLUMN meeting_status DROP DEFAULT;

INSERT INTO supabase_migrations.schema_migrations(version, name, statements) VALUES
 ('20261230163200','pr6_native_roles_and_lead_status',ARRAY['Native adaptation of 20261210150000 and 20261214130000; includes record ownership, scoped owner permissions, and nullable contact phone/meeting status'])
ON CONFLICT (version) DO NOTHING;

RESET ROLE;
