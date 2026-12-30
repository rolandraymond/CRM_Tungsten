ALTER TABLE public.crm_contacts DROP CONSTRAINT IF EXISTS crm_contacts_lead_status_check;
ALTER TABLE public.crm_contacts ADD CONSTRAINT crm_contacts_lead_status_check
  CHECK (lead_status IN ('جديد', 'قيد المتابعة', 'عقد', 'تم الفوز', 'عميل', 'خاسر'));
