-- Idempotent migration for already-initialized Native PostgreSQL (crm_tungsten) databases
-- Legacy status-only helper. Prefer scripts/migrations/20261230163200_pr6_native_roles_and_lead_status.sql.
-- Preserve both 'عقد' and 'عميل' so this older helper cannot undo the PR6 status extension.
DO $$
BEGIN
  ALTER TABLE public.crm_contacts DROP CONSTRAINT IF EXISTS crm_contacts_lead_status_check;
  ALTER TABLE public.crm_contacts
    ADD CONSTRAINT crm_contacts_lead_status_check
    CHECK (lead_status IN ('جديد', 'قيد المتابعة', 'عقد', 'تم الفوز', 'عميل', 'خاسر'));
END $$;
