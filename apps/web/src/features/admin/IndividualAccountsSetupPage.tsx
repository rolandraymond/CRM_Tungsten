import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../hooks/useGet';
import QueryState from '../../components/QueryState';
import Preferences from '../../components/Preferences';
import ChoiceSelect from '../../components/ChoiceSelect';
import {
  UserCheck,
  UserPlus,
  CheckCircle2,
  XCircle,
  Briefcase,
  Layers,
  ArrowRight,
  Plus,
  Trash2,
  RefreshCw,
  Users,
  Stethoscope,
  Building2,
  ShieldCheck,
  Phone,
  Eye,
  EyeOff,
} from 'lucide-react';

type BrandEntity = {
  id: string;
  company_name: string;
  industry: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  company_owner_id: string | null;
  workspace_id?: string | null;
};

type Workspace = {
  id: string;
  name: string;
  workspace_type: string;
  domain: string | null;
  is_active: boolean;
};

type Membership = {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  is_active: boolean;
};

type BrandService = {
  brand_id: string;
  service_id: string;
  is_active: boolean;
};

type UserItem = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
};

type ServiceItem = {
  id: string;
  service_name: string;
  service_code: string;
  is_active: boolean;
};

type BrandsSetupData = {
  data: {
    brands: BrandEntity[];
    workspaces: Workspace[];
    memberships: Membership[];
    brand_services: BrandService[];
    services: ServiceItem[];
    users: UserItem[];
  };
};

const BRAND_ROLES_AR = [
  { value: 'brand_owner', label: 'مالك البراند (Brand Owner - وصول وإدارة كاملة)' },
  { value: 'brand_manager', label: 'مدير البراند (Brand Manager - إدارة ومتابعة العمليات)' },
  { value: 'content_creator', label: 'صانع محتوى / المتحدث (Content Creator - مقابل الطبيب)' },
  { value: 'videographer_editor', label: 'مصور ومونتير (Videographer & Editor - إنتاج المحتوى)' },
  { value: 'customer_service', label: 'خدمة عملاء ومتابعة (Customer Service & Leads)' },
  { value: 'sales', label: 'مسؤول مبيعات البراند (Brand Sales Rep)' },
  { value: 'moderator', label: 'منسق عام (Brand Moderator)' },
] as const;

const BRAND_ROLES_EN = [
  { value: 'brand_owner', label: 'Brand Owner (Full Access & Management)' },
  { value: 'brand_manager', label: 'Brand Manager (Operations & Follow-up)' },
  { value: 'content_creator', label: 'Content Creator (Talent / Speaker)' },
  { value: 'videographer_editor', label: 'Videographer & Editor (Production)' },
  { value: 'customer_service', label: 'Customer Service & Leads' },
  { value: 'sales', label: 'Brand Sales Rep' },
  { value: 'moderator', label: 'Brand Moderator' },
] as const;

const BRAND_ROLE_LABELS: Record<string, string> = {
  brand_owner: 'مالك البراند (Brand Owner)',
  brand_manager: 'مدير البراند (Brand Manager)',
  content_creator: 'صانع محتوى / المتحدث (Talent)',
  videographer_editor: 'مصور ومونتير (Video Editor)',
  customer_service: 'خدمة عملاء ومتابعة (Customer Service)',
  sales: 'مسؤول مبيعات (Sales Rep)',
  moderator: 'منسق عام (Moderator)',
  owner: 'مالك البراند (Brand Owner)',
  manager: 'مدير العمليات (Operations Manager)',
};

export default function IndividualAccountsSetupPage({ token }: { token: string }) {
  const { i18n } = useTranslation();
  const ar = i18n.resolvedLanguage === 'ar';
  const BRAND_ROLES = ar ? BRAND_ROLES_AR : BRAND_ROLES_EN;
  const query = useGet<BrandsSetupData>('/api/admin/individuals-setup', token);
  const data = query.data?.data;

  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const lock = useRef(false);

  // New staff form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<string>('brand_owner');

  // New service form state
  const [serviceName, setServiceName] = useState('');

  // Selected brand
  const brand =
    data?.brands.find(b => b.id === selectedBrandId) ||
    data?.brands[0] ||
    null;

  // Workspace for selected brand
  const brandWorkspace = data?.workspaces.find(
    w => w.id === brand?.workspace_id || w.name === brand?.company_name
  );

  // Memberships for selected brand's workspace
  const brandMemberships = brandWorkspace
    ? (data?.memberships.filter(m => m.workspace_id === brandWorkspace.id) || [])
    : [];

  // Active services map for selected brand
  const activeServiceIds = new Set(
    (data?.brand_services || [])
      .filter(bs => bs.brand_id === brand?.id && bs.is_active)
      .map(bs => bs.service_id)
  );

  const userMap = new Map((data?.users || []).map(u => [u.id, u]));

  // Brand Owner user
  const brandOwnerMember = brandMemberships.find(m => m.role === 'brand_owner' || m.role === 'owner');
  const brandOwnerUser = brandOwnerMember ? userMap.get(brandOwnerMember.user_id) : (brand?.company_owner_id ? userMap.get(brand.company_owner_id) : null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 6000);
  };

  // Add team member or owner to brand
  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!brand) {
      showNotice('error', 'يرجى اختيار براند أولاً');
      return;
    }
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setNotice(null);

    try {
      const res = await fetch('/api/admin/individuals-setup/users', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          brand_id: brand.id,
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'فشل إنشاء الحساب');
      }

      showNotice('success', `تم إنشاء الحساب بنجاح وتعيينه للبراند كـ (${BRAND_ROLE_LABELS[role] || role})`);
      setFullName('');
      setEmail('');
      setPassword('');
      query.retry();
    } catch (err: any) {
      showNotice('error', err.message || 'تعذر إضافة الموظف للبراند');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  // Update membership role or active state
  async function handleUpdateMembership(workspaceId: string, userId: string, newRole: string, isActive: boolean) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);

    try {
      const res = await fetch('/api/admin/individuals-setup/membership', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workspace_id: workspaceId,
          user_id: userId,
          role: newRole,
          is_active: isActive,
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'فشل تحديث الصلاحية');
      }

      showNotice('success', 'تم حفظ التعديلات بنجاح');
      query.retry();
    } catch (err: any) {
      showNotice('error', err.message || 'حدث خطأ أثناء الحفظ');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  // Remove member from brand
  async function handleRemoveMember(workspaceId: string, userId: string) {
    if (!window.confirm('هل أنت متأكد من إزالة هذا العضو من فريق البراند؟')) return;
    if (lock.current) return;
    lock.current = true;
    setBusy(true);

    try {
      const res = await fetch('/api/admin/individuals-setup/membership', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ workspace_id: workspaceId, user_id: userId }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'فشل إزالة العضو');
      }

      showNotice('success', 'تمت إزالة العضو بنجاح');
      query.retry();
    } catch (err: any) {
      showNotice('error', err.message || 'تعذر إزالة العضو');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  // Toggle service for brand (equivalent to clinic_services)
  async function handleToggleService(serviceId: string, currentActive: boolean) {
    if (!brand) return;
    if (lock.current) return;
    lock.current = true;
    setBusy(true);

    try {
      const res = await fetch('/api/admin/individuals-setup/services/assign', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          brand_id: brand.id,
          service_id: serviceId,
          is_active: !currentActive,
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'فشل تحديث الخدمة');
      }

      query.retry();
    } catch (err: any) {
      showNotice('error', err.message || 'تعذر تحديث حالة الخدمة للبراند');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  // Add custom service to catalog
  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    const name = serviceName.trim();
    if (!name) return;

    if (lock.current) return;
    lock.current = true;
    setBusy(true);

    try {
      const res = await fetch('/api/admin/individuals-setup/services', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ service_name: name }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'فشل إضافة الخدمة');
      }

      showNotice('success', `تمت إضافة خدمة "${name}" إلى دليل خدمات البراند بنجاح`);
      setServiceName('');
      query.retry();
    } catch (err: any) {
      showNotice('error', err.message || 'تعذر إضافة الخدمة');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="page-backdrop min-h-dvh p-4 sm:p-8" dir={ar ? 'rtl' : 'ltr'}>
      <div className="mx-auto max-w-6xl">
        {/* Navigation Bar */}
        <header className="mb-6 flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-0.5">
            <Link
              to="/crm/dashboard"
              className="control flex items-center gap-1.5 text-xs font-bold bg-surface hover:bg-surface/80"
            >
              <ArrowRight size={14} className={!ar ? 'rotate-180' : ''} />
              <span>{ar ? 'العودة للوحة التحكم (CRM)' : 'Back to CRM'}</span>
            </Link>

            {/* Quick Switcher Tabs */}
            <Link
              to="/admin/setup"
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-muted hover:bg-surface hover:text-ink transition flex items-center gap-1.5"
            >
              <Stethoscope size={14} />
              <span>{ar ? 'العملاء والخدمات (العيادات)' : 'Clients & Services'}</span>
            </Link>

            <Link
              to="/admin/companies-setup"
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-muted hover:bg-surface hover:text-ink transition flex items-center gap-1.5"
            >
              <Building2 size={14} />
              <span>{ar ? 'حسابات وموظفي الشركات' : 'Company Accounts'}</span>
            </Link>

            <span className="rounded-xl px-3 py-1.5 text-xs font-bold bg-amber-500 text-white shadow-sm flex items-center gap-1.5">
              <UserCheck size={14} />
              <span>{ar ? 'حسابات وموظفي الأفراد' : 'Individual Accounts'}</span>
            </span>

            <Link
              to="/admin/team"
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-muted hover:bg-surface hover:text-ink transition flex items-center gap-1.5"
            >
              <Users size={14} />
              <span>{ar ? 'فريق عمل العيادات' : 'Clinics Team'}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            <Preferences />
          </div>
        </header>

        {/* Page Title & Overview */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 text-ink">
              <UserCheck className="text-amber-500" size={28} />
              <span>{ar ? 'إدارة حسابات وخدمات وفريق عمل البراندات الشخصية' : 'Personal Brands Accounts, Services & Team'}</span>
            </h1>
            <p className="text-sm text-muted mt-1">
              {ar
                ? 'نفس استراتيجية ونظام العيادات: إنشاء حساب لصاحب البراند، تخصيص وتفعيل الخدمات، وإضافة حسابات وصلاحيات فريق العمل لكل براند'
                : 'Same clinic strategy: create Brand Owner account, configure services, and manage team roles for each personal brand'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="control flex items-center gap-1.5 text-xs font-bold"
              disabled={busy || query.loading}
              onClick={() => query.retry()}
              title={ar ? 'تحديث البيانات' : 'Refresh'}
            >
              <RefreshCw size={14} className={query.loading ? 'animate-spin' : ''} />
              <span>{ar ? 'تحديث' : 'Refresh'}</span>
            </button>
            <Link
              to="/crm/companies"
              className="control text-xs font-bold text-amber-600 hover:text-amber-700 bg-amber-500/10 border-amber-500/30 flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>{ar ? '+ إضافة براند شخصي جديد' : '+ Add New Personal Brand'}</span>
            </Link>
          </div>
        </div>

        {notice && (
          <div
            className={`mb-6 rounded-2xl p-4 text-sm font-medium flex items-center gap-2 shadow-sm ${
              notice.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-700 border border-rose-500/20'
            }`}
            role="status"
          >
            {notice.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>{notice.message}</span>
          </div>
        )}

        {!data ? (
          <QueryState error={query.error} retry={query.retry} />
        ) : (data.brands || []).length === 0 ? (
          <div className="glass p-12 text-center rounded-2xl">
            <UserCheck className="mx-auto text-muted mb-3" size={48} />
            <h3 className="text-lg font-bold text-ink mb-1">
              {ar ? 'لا يوجد براندات مسجلة حتى الآن' : 'No personal brands registered yet'}
            </h3>
            <p className="text-sm text-muted mb-4">
              {ar
                ? 'يمكنك إضافة براند شخصي جديد من قسم "الشركات والعيادات" لتتمكن من إنشاء حسابه وإضافة فريقه وتخصيص خدماته'
                : 'Add a personal brand from Companies & Clinics to create its account, team, and services'}
            </p>
            <Link to="/crm/companies" className="control bg-amber-500! text-white! font-bold inline-flex items-center gap-2">
              <Plus size={16} />
              <span>{ar ? 'إضافة براند جديد الآن' : 'Add Brand Now'}</span>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Top Bar: Brand Selector */}
            <div className="lg:col-span-12 glass p-5 rounded-2xl shadow-sm border border-line">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-64 flex-1">
                  <ChoiceSelect
                    label={ar ? 'اختر البراند لإدارة حسابه وخدماته وفريق عمله:' : 'Select a personal brand to manage:'}
                    value={brand?.id || ''}
                    disabled={busy}
                    onChange={setSelectedBrandId}
                    options={data.brands.map(b => ({
                      value: b.id,
                      label: `${b.company_name} ${b.city ? `(${b.city})` : ''} • ${ar ? 'الحالة: نشط' : 'Status: Active'}`,
                    }))}
                  />
                </div>

                {brand && (
                  <div className="flex flex-wrap items-center gap-3 text-xs bg-surface/60 rounded-xl p-3 border border-line">
                    <span className="font-bold text-ink flex items-center gap-1.5">
                      <UserCheck size={14} className="text-amber-500" />
                      <span>{brand.company_name}</span>
                    </span>
                    {brand.phone && (
                      <span className="text-muted flex items-center gap-1" dir="ltr">
                        <Phone size={12} />
                        <span>{brand.phone}</span>
                      </span>
                    )}
                    <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      {ar ? 'مساحة العمل:' : 'Workspace:'} {brandWorkspace?.name || brand.company_name}
                    </span>
                    <span className="text-muted">
                      {ar ? `الأعضاء: ${brandMemberships.length} عضو` : `Members: ${brandMemberships.length}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Left Column: Brand Owner Account & Brand Team Staff (7 cols) */}
            <div className="lg:col-span-7 grid gap-6">
              {/* Card 1: Brand Owner Account Status */}
              <section className="glass p-5 rounded-2xl shadow-sm border border-line">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-line">
                  <h2 className="text-lg font-bold flex items-center gap-2 text-ink">
                    <ShieldCheck className="text-amber-500" size={20} />
                    <span>{ar ? 'حساب صاحب البراند (Brand Owner)' : 'Brand Owner Account'}</span>
                  </h2>
                  <span className="text-xs text-muted">{brand?.company_name}</span>
                </div>

                {brandOwnerUser ? (
                  <div className="rounded-xl border border-line bg-surface/60 p-4">
                    <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs mb-1">
                      <CheckCircle2 size={16} />
                      <span>{ar ? 'تم تفعيل حساب مالك البراند:' : 'Brand Owner account active:'}</span>
                    </div>
                    <p className="font-mono text-xs text-ink ps-6 font-bold" dir="ltr">
                      {brandOwnerUser.email}
                    </p>
                    <p className="text-[11px] text-muted ps-6 mt-1">
                      {ar
                        ? `الاسم: ${brandOwnerUser.full_name} · يمتلك وصولاً كاملاً لإدارة مساحة عمل البراند وفريقه وعملائه.`
                        : `Name: ${brandOwnerUser.full_name} · Full access to manage brand workspace, team, and leads.`}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4">
                    <div className="flex items-center gap-2 text-amber-700 font-bold text-xs mb-1">
                      <UserPlus size={16} />
                      <span>{ar ? 'صاحب هذا البراند لا يمتلك حساب دخول مسجل حتى الآن' : 'No Brand Owner login account registered yet'}</span>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      {ar
                        ? 'يمكنك إنشاء وتفعيل حساب مالك البراند مباشرة من خلال النموذج أدناه باختيار دور "مالك البراند".'
                        : 'Create and activate the Brand Owner account below by selecting the "Brand Owner" role.'}
                    </p>
                  </div>
                )}
              </section>

              {/* Card 2: Brand Team Accounts & Memberships (Identical to Clinic/Company Team) */}
              <section className="glass p-5 rounded-2xl shadow-sm border border-line">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-line">
                  <h2 className="text-lg font-bold flex items-center gap-2 text-ink">
                    <Users className="text-amber-500" size={20} />
                    <span>{ar ? `فريق عمل وموظفي البراند (${brandMemberships.length})` : `Brand Team & Staff (${brandMemberships.length})`}</span>
                  </h2>
                  <span className="text-xs text-muted">{ar ? 'صلاحيات وهيكل الفريق' : 'Roles & Hierarchy'}</span>
                </div>

                {/* Form to Add New Member to Brand Team */}
                <form onSubmit={handleAddMember} className="mb-6 rounded-xl border border-line bg-surface/60 p-4">
                  <h3 className="text-xs font-bold text-ink mb-3 flex items-center gap-1.5">
                    <UserPlus size={15} className="text-amber-500" />
                    <span>
                      {ar
                        ? 'إضافة عضو جديد لفريق البراند (صاحب البراند، صانع محتوى، مونتير، متابعة)'
                        : 'Add New Brand Team Member (Owner, Content Creator, Editor, Follow-up)'}
                    </span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="text-xs font-bold text-ink block mb-1">{ar ? 'الاسم بالكامل *' : 'Full Name *'}</label>
                      <input
                        type="text"
                        className="field w-full text-xs"
                        required
                        placeholder={ar ? 'مثال: د. حسام (صانع المحتوى)' : 'e.g. Dr. Hossam (Content Creator)'}
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-ink block mb-1">{ar ? 'البريد الإلكتروني *' : 'Email *'}</label>
                      <input
                        type="email"
                        className="field w-full text-xs"
                        required
                        dir="ltr"
                        placeholder="member@brand.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-ink block mb-1">{ar ? 'كلمة المرور المؤقتة *' : 'Temporary Password *'}</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className="field w-full text-xs pr-9"
                          required
                          minLength={8}
                          dir="ltr"
                          placeholder="••••••••"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(v => !v)}
                          aria-label={showPassword ? (ar ? 'إخفاء كلمة المرور' : 'Hide password') : (ar ? 'إظهار كلمة المرور' : 'Show password')}
                          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-muted hover:text-ink transition"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-ink block mb-1">{ar ? 'الدور والصلاحية *' : 'Role & Permissions *'}</label>
                      <select
                        className="field w-full text-xs font-bold text-amber-600"
                        value={role}
                        onChange={e => setRole(e.target.value)}
                      >
                        {BRAND_ROLES.map(r => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy || !fullName.trim() || !email.trim() || !password}
                      className="control bg-amber-500! text-white! font-bold text-xs py-2 px-4 shadow-sm"
                    >
                      {ar ? '+ إضافة العضو لفريق البراند' : '+ Add Member to Brand Team'}
                    </button>
                  </div>
                </form>

                {/* Team Members List */}
                <h3 className="text-xs font-bold text-ink mb-2">
                  {ar ? 'أعضاء وموظفي البراند الحاليين:' : 'Current Brand Team Members:'}
                </h3>
                {brandMemberships.length === 0 ? (
                  <p className="text-xs text-muted text-center py-6 border border-dashed border-line rounded-xl">
                    {ar
                      ? 'لا يوجد أعضاء مضافين لهذا البراند حتى الآن. استخدم النموذج أعلاه لإضافة صاحب البراند وموظفيه.'
                      : 'No members added for this brand yet. Use the form above to add the Brand Owner and team.'}
                  </p>
                ) : (
                  <div className="grid gap-2.5">
                    {brandMemberships.map(mem => {
                      const u = userMap.get(mem.user_id);
                      return (
                        <div
                          key={mem.id || mem.user_id}
                          className="rounded-xl border border-line bg-surface/70 p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-ink block">
                              {u?.full_name || (ar ? 'عضو الفريق' : 'Team Member')}
                            </span>
                            <span className="text-[11px] text-muted font-mono" dir="ltr">
                              {u?.email || mem.user_id}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
                            {/* Role selector dropdown */}
                            <select
                              className="field text-xs py-1 px-2 font-bold text-amber-600"
                              disabled={busy}
                              value={mem.role}
                              onChange={e =>
                                handleUpdateMembership(
                                  mem.workspace_id,
                                  mem.user_id,
                                  e.target.value,
                                  mem.is_active
                                )
                              }
                            >
                              {BRAND_ROLES.map(r => (
                                <option key={r.value} value={r.value}>
                                  {r.label.split(' - ')[0]}
                                </option>
                              ))}
                            </select>

                            {/* Active switch */}
                            <label className="flex items-center gap-1 text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={mem.is_active}
                                disabled={busy}
                                onChange={e =>
                                  handleUpdateMembership(
                                    mem.workspace_id,
                                    mem.user_id,
                                    mem.role,
                                    e.target.checked
                                  )
                                }
                              />
                              <span className={mem.is_active ? 'text-emerald-600 font-bold' : 'text-muted'}>
                                {mem.is_active ? (ar ? 'نشط' : 'Active') : (ar ? 'معطل' : 'Inactive')}
                              </span>
                            </label>

                            <button
                              type="button"
                              className="control text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1.5"
                              disabled={busy}
                              onClick={() => handleRemoveMember(mem.workspace_id, mem.user_id)}
                              title={ar ? 'إزالة العضو' : 'Remove Member'}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Right Column: Brand Services & Catalog (5 cols - like Clinic Services) */}
            <div className="lg:col-span-5 grid gap-6">
              {/* Services Management (Identical to Clinic Services in /admin/setup) */}
              <section className="glass p-5 rounded-2xl shadow-sm border border-line">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-line">
                  <h2 className="text-lg font-bold flex items-center gap-2 text-ink">
                    <Layers className="text-amber-500" size={20} />
                    <span>{ar ? `خدمات وباقات البراند (${activeServiceIds.size})` : `Brand Services & Packages (${activeServiceIds.size})`}</span>
                  </h2>
                </div>

                <p className="text-xs text-muted mb-3">
                  {ar
                    ? 'حدد الخدمات المتاحة لهذا البراند أو أضف خدمات جديدة (مثل نظام خدمات العيادات تماماً):'
                    : 'Enable services for this personal brand or add new ones (just like clinic services):'}
                </p>

                <div className="grid gap-2 max-h-72 overflow-y-auto mb-4 pe-1">
                  {(data.services || []).map(srv => {
                    const isActiveForBrand = activeServiceIds.has(srv.id);
                    return (
                      <div
                        key={srv.id}
                        className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition ${
                          isActiveForBrand
                            ? 'border-amber-500/40 bg-amber-500/5'
                            : 'border-line bg-surface/40 opacity-75'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-ink block">{srv.service_name}</span>
                          <span className="text-[10px] text-muted font-mono">{srv.service_code}</span>
                        </div>

                        <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={isActiveForBrand}
                            disabled={busy}
                            onChange={() => handleToggleService(srv.id, isActiveForBrand)}
                            className="rounded text-amber-500"
                          />
                          <span className={isActiveForBrand ? 'text-amber-700 font-bold' : 'text-muted'}>
                            {isActiveForBrand ? (ar ? 'مفعلة' : 'Active') : (ar ? 'غير مفعلة' : 'Inactive')}
                          </span>
                        </label>
                      </div>
                    );
                  })}
                </div>

                {/* Form to add custom service */}
                <form onSubmit={handleAddService} className="pt-3 border-t border-line">
                  <label className="text-xs font-bold text-ink block mb-1">
                    {ar ? 'إضافة خدمة أو باقة جديدة للدليل:' : 'Add New Service or Package:'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      className="field flex-1 text-xs"
                      required
                      placeholder={ar ? 'مثال: باقة تصوير 10 فيديوهات ريلز ومونتاج' : 'e.g. 10 Reels Shooting & Editing Package'}
                      value={serviceName}
                      onChange={e => setServiceName(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={busy || !serviceName.trim()}
                      className="control bg-amber-500! text-white! font-bold text-xs shrink-0"
                    >
                      {ar ? '+ إضافة خدمة' : '+ Add Service'}
                    </button>
                  </div>
                </form>
              </section>

              {/* Brand Overview Card */}
              {brand && (
                <section className="glass p-5 rounded-2xl shadow-sm border border-line text-xs">
                  <h3 className="text-sm font-bold text-ink mb-3 pb-2 border-b border-line flex items-center gap-2">
                    <Briefcase size={16} className="text-amber-500" />
                    <span>{ar ? 'ملخص بيانات البراند' : 'Brand Info Summary'}</span>
                  </h3>
                  <div className="grid gap-2">
                    <div className="flex justify-between">
                      <span className="text-muted">{ar ? 'اسم البراند:' : 'Brand Name:'}</span>
                      <span className="font-bold text-ink">{brand.company_name}</span>
                    </div>
                    {brand.phone && (
                      <div className="flex justify-between">
                        <span className="text-muted">{ar ? 'الهاتف:' : 'Phone:'}</span>
                        <span className="font-mono text-ink" dir="ltr">{brand.phone}</span>
                      </div>
                    )}
                    {brand.city && (
                      <div className="flex justify-between">
                        <span className="text-muted">{ar ? 'المدينة:' : 'City:'}</span>
                        <span className="text-ink">{brand.city}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted">{ar ? 'مساحة العمل:' : 'Workspace:'}</span>
                      <span className="font-mono text-ink">{brandWorkspace?.domain || 'client_brand'}</span>
                    </div>
                    <div className="pt-2 border-t border-line flex justify-end">
                      <Link
                        to="/crm/companies"
                        className="text-xs font-bold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1"
                      >
                        <span>{ar ? 'إدارة المنشآت والبراندات في CRM' : 'Manage Brands in CRM'}</span>
                        <ArrowRight size={13} className={ar ? 'rotate-180' : ''} />
                      </Link>
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
