-- Allow company_owner, company_manager, owner, manager, and sales in client_company workspaces.
CREATE OR REPLACE FUNCTION private.validate_crm_member_role_and_type()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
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
$function$;
