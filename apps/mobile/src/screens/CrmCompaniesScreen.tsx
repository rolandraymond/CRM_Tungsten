import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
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
} from '../components/UI';
import type { CrmCompany } from '../types';

export default function CrmCompaniesScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtNum, fmtCurrency, isOwner } = useApp();

  const [companies, setCompanies] = useState<CrmCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | 'clinic' | 'company' | 'brand'>('all');
  const [search, setSearch] = useState('');

  const [addEntityKind, setAddEntityKind] = useState<'clinic' | 'company' | 'brand' | null>(null);
  const [quickAddTarget, setQuickAddTarget] = useState<CrmCompany | null>(null);
  const [detailCompany, setDetailCompany] = useState<CrmCompany | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ data: CrmCompany[] }>(`/api/crm/workspaces/${activeWorkspace.id}/companies`);
      setCompanies(res.data || []);
    } catch (e) {
      console.warn('[Companies]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  function getKind(c: CrmCompany): 'clinic' | 'brand' | 'company' {
    if (c.industry === 'عيادة طبية' || c.industry === 'مركز طبي' || c.company_name.includes('عياد')) return 'clinic';
    if (c.industry === 'براند شخصي') return 'brand';
    return 'company';
  }

  async function openDetail(companyId: string) {
    if (!activeWorkspace) return;
    setDetailLoading(true);
    try {
      const res = await apiFetch<{ data: CrmCompany }>(
        `/api/crm/workspaces/${activeWorkspace.id}/companies/${companyId}`
      );
      setDetailCompany(res.data);
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setDetailLoading(false);
    }
  }

  function handleUnlinkContact(contactId: string, contactName: string) {
    if (!activeWorkspace || !detailCompany) return;
    Alert.alert(
      tr('إزالة الارتباط', 'Unlink'),
      tr(`هل أنت متأكد من إزالة ارتباط "${contactName}" بهذه المنشأة؟`, `Unlink "${contactName}" from this organization?`),
      [
        { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
        {
          text: tr('إزالة', 'Unlink'),
          style: 'destructive',
          onPress: async () => {
            try {
              await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contactId}`, {
                method: 'PATCH',
                body: JSON.stringify({ company_id: null, business_name: null }),
              });
              await openDetail(detailCompany.id);
              void load();
            } catch (e: any) {
              Alert.alert(tr('خطأ', 'Error'), e.message);
            }
          },
        },
      ]
    );
  }

  const filtered = useMemo(() => {
    return companies.filter((c) => {
      if (typeFilter !== 'all' && getKind(c) !== typeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${c.company_name} ${c.industry || ''} ${c.city || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [companies, typeFilter, search]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('المنشآت والعيادات والبراندات', 'Companies & Clinics')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />

      <View style={{ paddingHorizontal: 14, paddingTop: 10, gap: 8 }}>
        {isOwner ? (
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 6, flexWrap: 'wrap' }}>
            <TouchableOpacity
              onPress={() => setAddEntityKind('clinic')}
              style={{ backgroundColor: colors.purple, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 }}
            >
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ عيادة', '+ Clinic')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setAddEntityKind('company')}
              style={{ backgroundColor: colors.brandDark, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 }}
            >
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ شركة', '+ Company')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setAddEntityKind('brand')}
              style={{ backgroundColor: colors.blue, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 }}
            >
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ براند شخصي', '+ Brand')}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <PillRow
          selected={typeFilter}
          onSelect={(k) => setTypeFilter(k as any)}
          items={[
            { key: 'all', label: tr('الكل', 'All') },
            { key: 'clinic', label: tr('العيادات', 'Clinics') },
            { key: 'company', label: tr('الشركات', 'Companies') },
            { key: 'brand', label: tr('البراندات', 'Brands') },
          ]}
        />
        <SearchBar value={search} onChangeText={setSearch} placeholder={tr('بحث بالاسم أو المدينة...', 'Search name or city...')} />
      </View>

      {loading && companies.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={<EmptyState icon="business-outline" title={tr('لا توجد منشآت مسجلة', 'No organizations found')} />}
          renderItem={({ item }) => {
            const kind = getKind(item);
            const quickLabel =
              kind === 'clinic'
                ? tr('+ دكتور', '+ Doctor')
                : kind === 'brand'
                ? tr('+ شخص للبراند', '+ Brand Member')
                : tr('+ عميل', '+ Client');
            return (
              <Card>
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                      {item.company_name}
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2, textAlign: ar ? 'right' : 'left' }}>
                      {item.industry || '—'} {item.city ? `• ${item.city}` : ''}
                    </Text>
                  </View>
                  <Badge
                    label={kind === 'clinic' ? tr('عيادة', 'Clinic') : kind === 'brand' ? tr('براند', 'Brand') : tr('شركة', 'Company')}
                    tone={kind === 'clinic' ? 'purple' : kind === 'brand' ? 'blue' : 'amber'}
                  />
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
                  <Text style={{ color: colors.muted, fontSize: 11 }}>
                    {fmtNum(item.deals_count || 0)} {tr('صفقة', 'deals')} • {fmtCurrency(item.deals_total_amount || 0)}
                  </Text>
                  <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 6, alignItems: 'center' }}>
                    <TouchableOpacity
                      onPress={() => void openDetail(item.id)}
                      style={{
                        backgroundColor: colors.surfaceAlt,
                        borderWidth: 1,
                        borderColor: colors.border,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 9,
                      }}
                    >
                      <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>
                        {detailLoading ? '...' : tr('التفاصيل', 'Details')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setQuickAddTarget(item)}
                      style={{
                        backgroundColor: colors.amberBg,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 9,
                      }}
                    >
                      <Text style={{ color: colors.brandDark, fontSize: 11, fontWeight: '800' }}>{quickLabel}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            );
          }}
        />
      )}

      <AddEntityModal
        kind={addEntityKind}
        onClose={() => setAddEntityKind(null)}
        onSaved={() => {
          setAddEntityKind(null);
          void load();
        }}
      />

      <QuickAddMemberModal
        company={quickAddTarget}
        kind={quickAddTarget ? getKind(quickAddTarget) : 'company'}
        onClose={() => setQuickAddTarget(null)}
        onSaved={() => {
          setQuickAddTarget(null);
          void load();
        }}
      />

      <ModalSheet
        visible={Boolean(detailCompany)}
        title={detailCompany?.company_name || ''}
        onClose={() => setDetailCompany(null)}
      >
        {detailCompany ? (
          <View style={{ gap: 12 }}>
            <View style={{ backgroundColor: colors.surfaceAlt, padding: 12, borderRadius: 12, gap: 6 }}>
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
                {tr('المدينة:', 'City:')} {detailCompany.city || '—'}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
                {tr('الهاتف:', 'Phone:')} {detailCompany.phone || '—'}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
                {tr('النشاط:', 'Industry:')} {detailCompany.industry || '—'}
              </Text>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                {getKind(detailCompany) === 'clinic'
                  ? tr(`الأطباء المرتبطون (${detailCompany.contacts?.length || 0})`, `Linked Doctors (${detailCompany.contacts?.length || 0})`)
                  : getKind(detailCompany) === 'brand'
                  ? tr(`الأعضاء المرتبطون (${detailCompany.contacts?.length || 0})`, `Linked Members (${detailCompany.contacts?.length || 0})`)
                  : tr(`العملاء والموظفون (${detailCompany.contacts?.length || 0})`, `Staff & Clients (${detailCompany.contacts?.length || 0})`)}
              </Text>
              {!detailCompany.contacts || detailCompany.contacts.length === 0 ? (
                <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>
                  {tr('لا يوجد أشخاص مرتبطون حالياً', 'No linked contacts currently')}
                </Text>
              ) : (
                detailCompany.contacts.map((c) => (
                  <View
                    key={c.id}
                    style={{
                      flexDirection: ar ? 'row-reverse' : 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => {
                        setDetailCompany(null);
                        navigation.navigate('ContactDetail', { contactId: c.id });
                      }}
                    >
                      <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700', textAlign: ar ? 'right' : 'left' }}>
                        {c.full_name}
                      </Text>
                      <Text style={{ color: colors.muted, fontSize: 11, textAlign: ar ? 'right' : 'left' }}>
                        {c.job_title || c.lead_status || '—'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleUnlinkContact(c.id, c.full_name || '')}
                      style={{
                        backgroundColor: colors.roseBg,
                        paddingHorizontal: 9,
                        paddingVertical: 5,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: colors.rose, fontSize: 11, fontWeight: '700' }}>
                        {tr('إزالة الارتباط', 'Unlink')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : null}
      </ModalSheet>
    </View>
  );
}

function AddEntityModal({
  kind,
  onClose,
  onSaved,
}: {
  kind: 'clinic' | 'company' | 'brand' | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { activeWorkspace, apiFetch, tr } = useApp();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!activeWorkspace || !kind || !name.trim()) return;
    setSaving(true);
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/companies`, {
        method: 'POST',
        body: JSON.stringify({
          company_name: name.trim(),
          industry: kind === 'clinic' ? 'عيادة طبية' : kind === 'brand' ? 'براند شخصي' : 'شركة تجارية',
          city: city.trim() || null,
          phone: phone.trim() || null,
        }),
      });
      setName('');
      setCity('');
      setPhone('');
      onSaved();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalSheet
      visible={Boolean(kind)}
      title={
        kind === 'clinic'
          ? tr('إضافة عيادة جديدة', 'Add Clinic')
          : kind === 'brand'
          ? tr('إضافة براند شخصي', 'Add Personal Brand')
          : tr('إضافة شركة جديدة', 'Add Company')
      }
      onClose={onClose}
    >
      <InputField label={tr('الاسم *', 'Name *')} value={name} onChangeText={setName} />
      <InputField label={tr('المدينة', 'City')} value={city} onChangeText={setCity} />
      <InputField label={tr('الهاتف', 'Phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <PrimaryButton label={tr('حفظ', 'Save')} onPress={save} loading={saving} icon="checkmark" />
    </ModalSheet>
  );
}

function QuickAddMemberModal({
  company,
  kind,
  onClose,
  onSaved,
}: {
  company: CrmCompany | null;
  kind: 'clinic' | 'company' | 'brand';
  onClose: () => void;
  onSaved: () => void;
}) {
  const { activeWorkspace, apiFetch, tr } = useApp();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!activeWorkspace || !company || !fullName.trim() || !phone.trim()) {
      Alert.alert(tr('تنبيه', 'Required'), tr('يرجى إدخال الاسم ورقم الهاتف', 'Please enter name and phone'));
      return;
    }
    setSaving(true);
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts`, {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone_number: phone.trim(),
          company_id: company.id,
          business_name: company.company_name,
          medical_specialty: kind === 'clinic' ? roleTitle.trim() || 'طبيب' : null,
          job_title: roleTitle.trim() || (kind === 'brand' ? 'مسؤول براند' : kind === 'clinic' ? 'دكتور' : 'عميل'),
          lead_status: 'جديد',
        }),
      });
      setFullName('');
      setPhone('');
      setRoleTitle('');
      onSaved();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalSheet
      visible={Boolean(company)}
      title={
        kind === 'clinic'
          ? tr('إضافة دكتور للعيادة', 'Add Doctor to Clinic')
          : kind === 'brand'
          ? tr('إضافة شخص للبراند', 'Add Brand Member')
          : tr('إضافة عميل للشركة', 'Add Client to Company')
      }
      onClose={onClose}
    >
      <InputField label={tr('الاسم بالكامل *', 'Full Name *')} value={fullName} onChangeText={setFullName} />
      <InputField label={tr('رقم الهاتف *', 'Phone *')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <InputField
        label={kind === 'clinic' ? tr('التخصص الطبي', 'Medical Specialty') : tr('الدور / المسمى الوظيفي', 'Role / Job Title')}
        value={roleTitle}
        onChangeText={setRoleTitle}
      />
      <PrimaryButton label={tr('إضافة وربط', 'Add & Link')} onPress={save} loading={saving} icon="person-add" />
    </ModalSheet>
  );
}
