export type WorkspaceType = 'tungsten_internal' | 'client_company' | 'client_brand' | 'brand';
export type WorkspaceRole = 'owner' | 'manager' | 'sales' | 'company_owner' | 'company_manager' | 'brand_owner' | 'brand_manager' | 'moderator';

export type LeadStatus = 'جديد' | 'قيد المتابعة' | 'عقد' | 'تم الفوز' | 'عميل' | 'خاسر';
export type ActivityStatus = 'معاودة الاتصال' | 'مهتم' | 'اهتمام مستقبلي' | 'غير مهتم' | 'اجتماع';
export type MeetingStatus = 'محجوز' | 'لم يحضر' | 'حضر' | 'ملغي';
export type DealStage = 'مكالمة' | 'زيارة' | 'عرض سعر' | 'عقد' | 'عميل' | 'خسارة مغلقة' | 'غير مؤهل' | 'فقدان العميل';
export type ActivityType = 'مكالمة' | 'اجتماع' | 'ملاحظة' | 'مهمة' | 'متابعة';
export type CompletionStatus = 'قيد الانتظار' | 'مكتمل' | 'ملغي';

export const LEAD_STATUSES: LeadStatus[] = ['جديد', 'قيد المتابعة', 'عقد', 'تم الفوز', 'خاسر'];
export const ACTIVITY_STATUSES: ActivityStatus[] = ['معاودة الاتصال', 'مهتم', 'اهتمام مستقبلي', 'غير مهتم', 'اجتماع'];
export const MEETING_STATUSES: MeetingStatus[] = ['محجوز', 'حضر', 'لم يحضر', 'ملغي'];
export const WON_DEAL_STAGES: DealStage[] = ['عقد', 'عميل', 'فقدان العميل'];
export const ALL_DEAL_STAGES: DealStage[] = ['مكالمة', 'زيارة', 'عرض سعر', 'عقد', 'عميل', 'خسارة مغلقة', 'غير مؤهل', 'فقدان العميل'];

export interface AuthUser {
  id: string;
  email: string | null;
  role: string;
  created_at: string;
  user_metadata: Record<string, any>;
}

export interface AuthSession {
  access_token: string;
  token_type: 'bearer';
  expires_at: number;
  expires_in: number;
  user: AuthUser;
}

export interface AdminStatus {
  is_admin: boolean;
  is_owner: boolean;
  is_manager: boolean;
  is_sales: boolean;
  is_company_owner?: boolean;
  is_company_manager?: boolean;
  is_client_company?: boolean;
  is_brand_owner?: boolean;
  is_brand_manager?: boolean;
  is_client_brand?: boolean;
  is_clinic_user?: boolean;
  clinic_name?: string | null;
  clinic_role?: string | null;
  internal_role: string | null;
}

export interface Workspace {
  id: string;
  name: string;
  workspace_type: WorkspaceType;
  domain: string | null;
  is_active: boolean;
  my_role?: WorkspaceRole;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  manager_id: string | null;
  is_active: boolean;
  created_at: string;
  email?: string;
  full_name?: string;
}

export interface CrmCompany {
  id: string;
  workspace_id: string;
  company_name: string;
  industry: string | null;
  phone: string | null;
  website: string | null;
  city: string | null;
  address: string | null;
  company_owner_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  deals_count?: number;
  deals_total_amount?: number;
  contacts?: CrmContact[];
}

export interface PlanServiceItem {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  description?: string;
}

export interface PlanDetails {
  plan_name: string;
  plan_tier: string;
  plan_code: string;
  pricing_location: string;
  price: number;
  billing_cycle: string;
  status: string;
  is_approved: boolean;
  badge?: string;
  description?: string;
  strategy_goal?: string;
  diagnostics?: {
    account: string;
    platform: string;
    engagement_rate: string;
    analysis_date: string;
    status_label: string;
  };
  services: PlanServiceItem[];
  available_plans?: Record<string, any>;
}

export interface CrmDeal {
  id: string;
  workspace_id: string;
  deal_name: string;
  deal_stage: DealStage;
  deal_amount: number;
  currency: string;
  closing_date: string | null;
  deal_owner_id: string;
  company_id: string | null;
  company_name?: string | null;
  owner_name?: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  contacts?: Array<{
    id: string;
    lead_id?: string | null;
    full_name: string;
    phone_number: string;
    email: string | null;
  }>;
}

export interface CrmActivity {
  id: string;
  workspace_id: string;
  activity_type: ActivityType;
  title: string;
  details: string | null;
  start_date: string | null;
  due_date: string | null;
  performed_at: string | null;
  completion_status: CompletionStatus;
  meeting_status: MeetingStatus | null;
  contact_id: string | null;
  deal_id: string | null;
  company_id: string | null;
  assigned_user_id: string;
  created_by: string;
  created_at: string;
  author_name?: string;
  crm_contacts?: { full_name: string; phone_number?: string } | null;
  crm_companies?: { company_name: string } | null;
  crm_deals?: { deal_name: string } | null;
}

export interface CrmContact {
  id: string;
  workspace_id: string;
  lead_id: string | null;
  full_name: string;
  job_title: string | null;
  phone_number: string;
  whatsapp_number: string | null;
  business_phone: string | null;
  company_phone: string | null;
  email: string | null;
  social_profile_link: string | null;
  business_name: string | null;
  medical_specialty: string | null;
  clinic_address: string | null;
  city: string | null;
  district: string | null;
  google_maps: string | null;
  website: string | null;
  business_instagram: string | null;
  business_facebook: string | null;
  branch_count: number | null;
  source_platform: string | null;
  ad_id: string | null;
  lead_status: LeadStatus;
  meeting_date: string | null;
  follow_up_date: string | null;
  activity_status: string | null;
  meeting_status: MeetingStatus | null;
  contact_owner_id: string;
  company_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator_name?: string;
  creator_email?: string;
  owner_name?: string;
  owner_email?: string;
  deal_id?: string | null;
  deal_name?: string | null;
  deal_stage?: string | null;
  deal_amount?: number | null;
  plan_details?: PlanDetails | null;
  company?: CrmCompany | null;
  deals?: CrmDeal[];
  activities?: CrmActivity[];
  audit_logs?: any[];
}

export interface ClinicLead {
  id: string;
  clinic_id: string;
  full_name: string;
  phone: string;
  status: string;
  source: string;
  service_name?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface ChatThread {
  id: string;
  clinic_id: string;
  platform: string;
  participant_name?: string | null;
  participant_id?: string | null;
  last_message?: string | null;
  last_message_at?: string | null;
  unread_count?: number;
  lead_id?: string | null;
}
