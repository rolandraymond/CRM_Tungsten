import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  InputField,
  LoadingView,
  ModalSheet,
  PillRow,
  PrimaryButton,
  SearchBar,
  SelectField,
} from '../components/UI';
import {
  ACTIVITY_STATUSES,
  LEAD_STATUSES,
  type ActivityStatus,
  type CrmCompany,
  type CrmContact,
  type LeadStatus,
} from '../types';

export default function CrmContactsScreen({ navigation }: { navigation: any }) {
  const {
    activeWorkspace,
    apiFetch,
    ar,
    colors,
    tr,
    fmtNum,
    fmtCurrency,
    labelLeadStatus,
    labelActivityStatus,
    session,
    isSales,
  } = useApp();

  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [companies, setCompanies] = useState<CrmCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [category, setCategory] = useState<'all' | 'individual' | 'clinic' | 'company'>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [myOnly, setMyOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CrmContact | undefined>(undefined);
  const [statusTarget, setStatusTarget] = useState<CrmContact | null>(null);

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const [cRes, compRes] = await Promise.all([
        apiFetch<{ data: CrmContact[] }>(`/api/crm/workspaces/${activeWorkspace.id}/contacts?limit=500`),
        apiFetch<{ data: CrmCompany[] }>(`/api/crm/workspaces/${activeWorkspace.id}/companies`),
      ]);
      setContacts(cRes.data || []);
      setCompanies(compRes.data || []);
    } catch (e) {
      console.warn('[Contacts]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeLeads = useMemo(() => {
    return contacts.filter((c) => {
      const st = c.lead_status;
      // Won / Contract clients move to Won Deals
      if (st === 'تم الفوز' || st === 'عميل' || st === 'عقد') return false;
      if (category === 'clinic' && !c.medical_specialty) return false;
      if (category === 'company' && (Boolean(c.medical_specialty) || !c.company_id)) return false;
      if (category === 'individual' && (Boolean(c.medical_specialty) || Boolean(c.company_id))) return false;
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (myOnly && c.contact_owner_id !== session?.user?.id) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${c.full_name} ${c.phone_number} ${c.lead_id || ''} ${c.business_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, category, statusFilter, myOnly, search, session?.user?.id]);

  async function quickPatch(contact: CrmContact, patch: Partial<CrmContact>) {
    if (!activeWorkspace) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      void load();
    } catch (err: any) {
      Alert.alert(tr('خطأ', 'Error'), err.message);
    }
  }

  function openWhatsApp(phone?: string | null) {
    if (!phone) return;
    const clean = phone.replace(/[^\d]/g, '');
    if (!clean) return;
    const intl = clean.startsWith('0') ? '2' + clean : clean;
    void Linking.openURL(`https://wa.me/${intl}`);
  }

  function statusTone(st: string) {
    if (st === 'تم الفوز' || st === 'عميل' || st === 'عقد') return 'emerald' as const;
    if (st === 'قيد المتابعة') return 'amber' as const;
    if (st === 'خاسر') return 'rose' as const;
    return 'blue' as const;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: '100%', overflow: 'hidden' }}>
      <AppHeader
        title={tr('العملاء المحتملين', 'Leads Pipeline')}
        rightAction={
          <TouchableOpacity
            onPress={() => {
              setEditing(undefined);
              setModalOpen(true);
            }}
            style={{
              backgroundColor: colors.brandDark,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('إضافة', 'Add')}</Text>
          </TouchableOpacity>
        }
      />

      <View style={{ paddingHorizontal: 14, paddingTop: 10, gap: 8 }}>
        <PillRow
          selected={category}
          onSelect={(k) => setCategory(k as any)}
          items={[
            { key: 'all', label: tr('الكل', 'All') },
            { key: 'individual', label: tr('براند شخصي', 'Personal Brand') },
            { key: 'clinic', label: tr('العيادات', 'Clinics') },
            { key: 'company', label: tr('الشركات', 'Companies') },
          ]}
        />

        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={tr('بحث بالاسم، الهاتف، Lead ID...', 'Search name, phone, Lead ID...')}
        />

        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, width: '100%' }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <PillRow
              selected={statusFilter}
              onSelect={setStatusFilter}
              items={[
                { key: 'all', label: tr('كل الحالات', 'All Statuses') },
                { key: 'جديد', label: labelLeadStatus('جديد') },
                { key: 'قيد المتابعة', label: labelLeadStatus('قيد المتابعة') },
                { key: 'عقد', label: labelLeadStatus('عقد') },
                { key: 'خاسر', label: labelLeadStatus('خاسر') },
              ]}
            />
          </View>
          {!isSales ? (
            <TouchableOpacity
              onPress={() => setMyOnly((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 10,
                backgroundColor: myOnly ? colors.blueBg : colors.surface,
                borderWidth: 1,
                borderColor: myOnly ? colors.blue : colors.border,
              }}
            >
              <Text style={{ color: myOnly ? colors.blue : colors.muted, fontSize: 11, fontWeight: '700' }}>
                {tr('لي فقط', 'Mine')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading && contacts.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={activeLeads}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title={tr('لا يوجد عملاء محتملون', 'No leads found')}
              subtitle={tr('اضغط "إضافة" لإضافة ليد جديد', 'Tap Add to create a new lead')}
            />
          }
          renderItem={({ item }) => {
            const hasAmount = item.deal_amount && Number(item.deal_amount) > 0;
            return (
              <Card onPress={() => navigation.navigate('ContactDetail', { contactId: item.id })}>
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800' }}>
                        {item.full_name}
                      </Text>
                      {item.lead_id ? <Badge label={item.lead_id} /> : null}
                    </View>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2, textAlign: ar ? 'right' : 'left' }}>
                      {item.business_name || item.job_title || tr('عميل محتمل', 'Lead')}
                    </Text>
                  </View>
                  <Badge label={labelLeadStatus(item.lead_status)} tone={statusTone(item.lead_status)} />
                </View>

                <View
                  style={{
                    flexDirection: ar ? 'row-reverse' : 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 10,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }}
                >
                  <Text style={{ color: hasAmount ? colors.emerald : colors.muted, fontSize: 12, fontWeight: '800' }}>
                    {hasAmount
                      ? fmtCurrency(item.deal_amount)
                      : tr('لم يحدد أي باكيدج', 'No package set')}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>{item.phone_number}</Text>
                </View>

                {/* Quick Mobile Actions */}
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <TouchableOpacity
                    onPress={() => void Linking.openURL(`tel:${item.phone_number}`)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: colors.surfaceAlt,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 9,
                    }}
                  >
                    <Ionicons name="call-outline" size={14} color={colors.ink} />
                    <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>{tr('اتصال', 'Call')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => openWhatsApp(item.whatsapp_number || item.phone_number)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: colors.emeraldBg,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 9,
                    }}
                  >
                    <Ionicons name="logo-whatsapp" size={14} color={colors.emerald} />
                    <Text style={{ color: colors.emerald, fontSize: 11, fontWeight: '700' }}>{tr('واتساب', 'WhatsApp')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setStatusTarget(item)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: colors.amberBg,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 9,
                    }}
                  >
                    <Ionicons name="swap-horizontal" size={14} color={colors.brandDark} />
                    <Text style={{ color: colors.brandDark, fontSize: 11, fontWeight: '700' }}>
                      {tr('الحالة', 'Status')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setEditing(item);
                      setModalOpen(true);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: colors.surfaceAlt,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 9,
                    }}
                  >
                    <Ionicons name="create-outline" size={14} color={colors.ink} />
                    <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>{tr('تعديل', 'Edit')}</Text>
                  </TouchableOpacity>
                </View>

                {item.activity_status ? (
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6, textAlign: ar ? 'right' : 'left' }}>
                    {tr('حالة النشاط:', 'Activity:')} {labelActivityStatus(item.activity_status)} • {fmtNum(item.branch_count || 1)} {tr('فرع', 'branch')}
                  </Text>
                ) : null}
              </Card>
            );
          }}
        />
      )}

      <ModalSheet
        visible={Boolean(statusTarget)}
        title={statusTarget ? `${tr('تغيير حالة العميل:', 'Change Lead Status:')} ${statusTarget.full_name}` : ''}
        onClose={() => setStatusTarget(null)}
      >
        <View style={{ gap: 8 }}>
          {LEAD_STATUSES.map((st) => {
            const active = statusTarget?.lead_status === st;
            return (
              <TouchableOpacity
                key={st}
                onPress={() => {
                  const target = statusTarget;
                  setStatusTarget(null);
                  if (target) void quickPatch(target, { lead_status: st });
                }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: active ? colors.brandDark : colors.border,
                  backgroundColor: active ? colors.amberBg : colors.surfaceAlt,
                  flexDirection: ar ? 'row-reverse' : 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: active ? colors.brandDark : colors.ink, fontSize: 13, fontWeight: '800' }}>
                  {labelLeadStatus(st)}
                </Text>
                {active ? <Ionicons name="checkmark-circle" size={18} color={colors.brandDark} /> : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ModalSheet>

      <LeadFormModal
        visible={modalOpen}
        contact={editing}
        companies={companies}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          void load();
        }}
      />
    </View>
  );
}

function LeadFormModal({
  visible,
  contact,
  companies,
  onClose,
  onSaved,
}: {
  visible: boolean;
  contact?: CrmContact;
  companies: CrmCompany[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { activeWorkspace, apiFetch, tr, labelLeadStatus, labelActivityStatus, colors, ar } = useApp();
  const [formTab, setFormTab] = useState<'identity' | 'business' | 'campaign'>('identity');
  const [cat, setCat] = useState<'individual' | 'clinic' | 'company'>('individual');
  const [leadId, setLeadId] = useState('');
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [socialUrl, setSocialUrl] = useState('');

  const [businessName, setBusinessName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [branchCount, setBranchCount] = useState('1');
  const [clinicAddress, setClinicAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [packageName, setPackageName] = useState('');
  const [dealAmount, setDealAmount] = useState('');

  const [sourcePlatform, setSourcePlatform] = useState('Manual Entry');
  const [adId, setAdId] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [leadStatus, setLeadStatus] = useState<LeadStatus>('جديد');
  const [activityStatus, setActivityStatus] = useState<ActivityStatus>('معاودة الاتصال');
  const [saving, setSaving] = useState(false);
  const submittingRef = useRef(false);

  const clinicsList = useMemo(
    () =>
      companies.filter(
        (c) => c.industry === 'عيادة طبية' || c.industry === 'مركز طبي' || c.company_name.includes('عياد')
      ),
    [companies]
  );
  const brandsList = useMemo(
    () => companies.filter((c) => c.industry === 'براند شخصي'),
    [companies]
  );
  const generalCompaniesList = useMemo(
    () =>
      companies.filter(
        (c) =>
          !(c.industry === 'عيادة طبية' || c.industry === 'مركز طبي' || c.company_name.includes('عياد')) &&
          c.industry !== 'براند شخصي'
      ),
    [companies]
  );

  const activeEntityList =
    cat === 'clinic' ? clinicsList : cat === 'company' ? generalCompaniesList : brandsList;

  useEffect(() => {
    if (!visible) return;
    setFormTab('identity');
    setCat(contact?.medical_specialty ? 'clinic' : contact?.company_id ? 'company' : 'individual');
    setLeadId(contact?.lead_id || `LEAD-${Math.floor(100000 + Math.random() * 900000)}`);
    setFullName(contact?.full_name || '');
    setJobTitle(contact?.job_title || '');
    setPhone(contact?.phone_number || '');
    setSecondaryPhone(contact?.business_phone || '');
    setWhatsapp(contact?.whatsapp_number || '');
    setEmail(contact?.email || '');
    setSocialUrl(contact?.social_profile_link || '');
    setBusinessName(contact?.business_name || '');
    setSpecialty(contact?.medical_specialty || '');
    setCompanyPhone(contact?.company_phone || '');
    setCity(contact?.city || '');
    setDistrict(contact?.district || '');
    setBranchCount(String(contact?.branch_count || 1));
    setClinicAddress(contact?.clinic_address || '');
    setWebsite(contact?.website || '');
    setGoogleMapsUrl(contact?.google_maps || '');
    setInstagramUrl(contact?.business_instagram || '');
    setFacebookUrl(contact?.business_facebook || '');
    setCompanyId(contact?.company_id || '');
    setPackageName(contact?.deal_name || '');
    setDealAmount(contact?.deal_amount && Number(contact.deal_amount) > 0 ? String(contact.deal_amount) : '');
    setSourcePlatform(contact?.source_platform || 'Manual Entry');
    setAdId(contact?.ad_id || '');
    setNextFollowUpDate(contact?.follow_up_date || '');
    setLeadStatus(contact?.lead_status || 'جديد');
    setActivityStatus((contact?.activity_status as ActivityStatus) || 'معاودة الاتصال');
  }, [visible, contact]);

  async function save() {
    if (!activeWorkspace || submittingRef.current) return;
    if (!fullName.trim() || !phone.trim()) {
      setFormTab('identity');
      Alert.alert(tr('تنبيه', 'Required'), tr('يرجى إدخال الاسم ورقم الهاتف', 'Please enter name and phone number'));
      return;
    }
    submittingRef.current = true;
    setSaving(true);
    try {
      const payload: any = {
        lead_id: leadId.trim(),
        full_name: fullName.trim(),
        job_title: jobTitle.trim() || null,
        phone_number: phone.trim(),
        business_phone: secondaryPhone.trim() || null,
        whatsapp_number: whatsapp.trim() || null,
        email: email.trim() || null,
        social_profile_link: socialUrl.trim() || null,
        business_name: businessName.trim() || (cat === 'individual' ? 'براند شخصي' : null),
        medical_specialty: cat === 'clinic' ? specialty.trim() || 'طبيب' : null,
        company_phone: cat === 'company' ? companyPhone.trim() || null : null,
        city: city.trim() || null,
        district: district.trim() || null,
        branch_count: Math.max(1, Number(branchCount) || 1),
        clinic_address: clinicAddress.trim() || null,
        website: website.trim() || null,
        google_maps: googleMapsUrl.trim() || null,
        business_instagram: instagramUrl.trim() || null,
        business_facebook: facebookUrl.trim() || null,
        company_id: companyId || null,
        source_platform: sourcePlatform,
        ad_id: adId.trim() || null,
        follow_up_date: nextFollowUpDate.trim() || null,
        lead_status: leadStatus,
        activity_status: activityStatus,
        ...(dealAmount.trim() ? { deal_amount: Number(dealAmount) || 0 } : {}),
        ...(packageName.trim() ? { package_name: packageName.trim() } : {}),
      };
      if (contact) {
        await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <ModalSheet
      visible={visible}
      title={contact ? tr('تعديل بيانات الليد', 'Edit Lead') : tr('إضافة ليد جديد', 'Add New Lead')}
      onClose={onClose}
    >
      <PillRow
        selected={cat}
        onSelect={(k) => {
          const nextCat = k as 'individual' | 'clinic' | 'company';
          setCat(nextCat);
          const nextList =
            nextCat === 'clinic' ? clinicsList : nextCat === 'company' ? generalCompaniesList : brandsList;
          if (companyId && !nextList.some((item) => item.id === companyId)) {
            setCompanyId('');
          }
        }}
        items={[
          { key: 'individual', label: tr('براند شخصي', 'Personal Brand') },
          { key: 'clinic', label: tr('عيادة / دكتور', 'Clinic / Doctor') },
          { key: 'company', label: tr('شركة', 'Company') },
        ]}
      />
      <View style={{ height: 8 }} />
      <PillRow
        selected={formTab}
        onSelect={(k) => setFormTab(k as any)}
        items={[
          { key: 'identity', label: tr('1. الهوية', '1. Identity') },
          { key: 'business', label: tr('2. المنشأة والباقة', '2. Business') },
          { key: 'campaign', label: tr('3. الحملة والمسار', '3. Campaign') },
        ]}
      />
      <View style={{ height: 10 }} />

      {formTab === 'identity' ? (
        <>
          <InputField label={tr('ID العميل', 'Lead ID')} value={leadId} onChangeText={setLeadId} />
          <InputField label={tr('الاسم بالكامل *', 'Full Name *')} value={fullName} onChangeText={setFullName} />
          <InputField label={tr('المسمى الوظيفي / التخصص', 'Job Title')} value={jobTitle} onChangeText={setJobTitle} />
          <InputField label={tr('رقم الهاتف *', 'Phone Number *')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <InputField label={tr('هاتف إضافي', 'Secondary Phone')} value={secondaryPhone} onChangeText={setSecondaryPhone} keyboardType="phone-pad" />
          <InputField label={tr('واتساب', 'WhatsApp')} value={whatsapp} onChangeText={setWhatsapp} keyboardType="phone-pad" />
          <InputField label={tr('البريد الإلكتروني', 'Email')} value={email} onChangeText={setEmail} keyboardType="email-address" />
          <InputField label={tr('رابط الملف الشخصي (Social)', 'Social Profile URL')} value={socialUrl} onChangeText={setSocialUrl} />
        </>
      ) : null}

      {formTab === 'business' ? (
        <>
          {activeEntityList.length > 0 ? (
            <SelectField
              label={
                cat === 'clinic'
                  ? tr('العيادة الطبية المرتبطة', 'Linked Medical Clinic')
                  : cat === 'company'
                  ? tr('الشركة المرتبطة', 'Linked Company')
                  : tr('البراند الشخصي المرتبط', 'Linked Personal Brand')
              }
              value={companyId}
              onSelect={(val) => {
                setCompanyId(val);
                const matched = activeEntityList.find((c) => c.id === val);
                if (matched) {
                  setBusinessName(matched.company_name);
                }
              }}
              options={[
                { value: '', label: tr('-- بدون ربط --', '-- None --') },
                ...activeEntityList.map((c) => ({ value: c.id, label: c.company_name })),
              ]}
            />
          ) : null}

          <InputField
            label={cat === 'clinic' ? tr('اسم العيادة', 'Clinic Name') : tr('اسم النشاط / الشركة', 'Business Name')}
            value={businessName}
            onChangeText={setBusinessName}
          />
          {cat === 'clinic' ? (
            <InputField label={tr('التخصص الطبي', 'Medical Specialty')} value={specialty} onChangeText={setSpecialty} />
          ) : null}
          {cat === 'company' ? (
            <InputField label={tr('هاتف الشركة', 'Company Phone')} value={companyPhone} onChangeText={setCompanyPhone} keyboardType="phone-pad" />
          ) : null}
          <InputField label={tr('المدينة', 'City')} value={city} onChangeText={setCity} />
          <InputField label={tr('الحي / المنطقة', 'District')} value={district} onChangeText={setDistrict} />
          <InputField label={tr('عدد الفروع', 'Branch Count')} value={branchCount} onChangeText={setBranchCount} keyboardType="numeric" />
          <InputField label={tr('العنوان أو الموقع', 'Address / Location')} value={clinicAddress} onChangeText={setClinicAddress} />
          <InputField label={tr('الموقع الإلكتروني', 'Website')} value={website} onChangeText={setWebsite} />
          <InputField label={tr('رابط خرائط جوجل', 'Google Maps URL')} value={googleMapsUrl} onChangeText={setGoogleMapsUrl} />
          <InputField label={tr('إنستجرام', 'Instagram')} value={instagramUrl} onChangeText={setInstagramUrl} />
          <InputField label={tr('فيسبوك', 'Facebook')} value={facebookUrl} onChangeText={setFacebookUrl} />
          <InputField label={tr('اسم الباكيدج (اختياري)', 'Package Name (Optional)')} value={packageName} onChangeText={setPackageName} />
          <InputField
            label={tr('سعر الباكيدج (اختياري)', 'Package Price (Optional)')}
            value={dealAmount}
            onChangeText={setDealAmount}
            keyboardType="numeric"
            placeholder={tr('اتركه فارغاً: لم يحدد أي باكيدج', 'Leave empty: No package set')}
          />
        </>
      ) : null}

      {formTab === 'campaign' ? (
        <>
          <SelectField
            label={tr('منصة المصدر', 'Source Platform')}
            value={sourcePlatform}
            onSelect={setSourcePlatform}
            options={[
              { value: 'Facebook Ads', label: 'Facebook Ads' },
              { value: 'Instagram Ads', label: 'Instagram Ads' },
              { value: 'TikTok Ads', label: 'TikTok Ads' },
              { value: 'Google Ads', label: 'Google Ads' },
              { value: 'WhatsApp Direct', label: 'WhatsApp Direct' },
              { value: 'Referral', label: 'Referral' },
              { value: 'Manual Entry', label: 'Manual Entry' },
            ]}
          />
          <InputField label={tr('معرف الإعلان (Ad ID)', 'Ad ID')} value={adId} onChangeText={setAdId} />
          <InputField
            label={tr('تاريخ المتابعة القادمة (YYYY-MM-DD)', 'Next Follow-up Date (YYYY-MM-DD)')}
            value={nextFollowUpDate}
            onChangeText={setNextFollowUpDate}
            placeholder="2026-12-20"
          />
          <SelectField
            label={tr('حالة العميل', 'Lead Status')}
            value={leadStatus}
            onSelect={(v) => setLeadStatus(v as LeadStatus)}
            options={LEAD_STATUSES.map((s) => ({ value: s, label: labelLeadStatus(s) }))}
          />
          <SelectField
            label={tr('حالة النشاط', 'Activity Status')}
            value={activityStatus}
            onSelect={(v) => setActivityStatus(v as ActivityStatus)}
            options={ACTIVITY_STATUSES.map((s) => ({ value: s, label: labelActivityStatus(s) }))}
          />
        </>
      ) : null}

      <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, marginTop: 6 }}>
        {formTab !== 'identity' ? (
          <TouchableOpacity
            onPress={() => setFormTab(formTab === 'campaign' ? 'business' : 'identity')}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>{tr('السابق', 'Previous')}</Text>
          </TouchableOpacity>
        ) : null}
        {formTab !== 'campaign' ? (
          <TouchableOpacity
            onPress={() => setFormTab(formTab === 'identity' ? 'business' : 'campaign')}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 12,
              backgroundColor: colors.surfaceAlt,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>{tr('التالي', 'Next')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={{ height: 8 }} />
      <PrimaryButton
        label={saving ? tr('جاري الحفظ...', 'Saving...') : tr('حفظ الليد', 'Save Lead')}
        onPress={save}
        loading={saving}
        icon="checkmark"
      />
    </ModalSheet>
  );
}
