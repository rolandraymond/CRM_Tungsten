import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Linking, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  AppHeader,
  Badge,
  Card,
  InputField,
  LoadingView,
  ModalSheet,
  PillRow,
  PrimaryButton,
  SelectField,
} from '../components/UI';
import {
  ACTIVITY_STATUSES,
  ALL_DEAL_STAGES,
  LEAD_STATUSES,
  MEETING_STATUSES,
  type ActivityType,
  type CrmContact,
  type DealStage,
  type LeadStatus,
  type MeetingStatus,
  type WorkspaceMember,
} from '../types';

export default function CrmContactDetailScreen({ route, navigation }: { route: any; navigation: any }) {
  const { contactId } = route.params as { contactId: string };
  const {
    activeWorkspace,
    apiFetch,
    ar,
    colors,
    tr,
    fmtNum,
    fmtCurrency,
    fmtDate,
    labelLeadStatus,
    labelActivityStatus,
    labelDealStage,
    labelMeetingStatus,
    labelActivityType,
    isSales,
  } = useApp();

  const [contact, setContact] = useState<CrmContact | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [logType, setLogType] = useState<ActivityType>('ملاحظة');
  const [logTitle, setLogTitle] = useState('');
  const [logDetails, setLogDetails] = useState('');
  const [logging, setLogging] = useState(false);
  const [feedFilter, setFeedFilter] = useState<'all' | 'notes' | 'calls' | 'meetings' | 'audit'>('all');

  const [transferOpen, setTransferOpen] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [packageOpen, setPackageOpen] = useState(false);
  const [pkgName, setPkgName] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  const load = useCallback(async () => {
    if (!activeWorkspace || !contactId) return;
    try {
      const [cRes, mRes] = await Promise.all([
        apiFetch<{ data: CrmContact }>(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contactId}`),
        apiFetch<{ data: WorkspaceMember[] }>(`/api/crm/workspaces/${activeWorkspace.id}/members`).catch(() => ({
          data: [],
        })),
      ]);
      setContact(cRes.data);
      setMembers(mRes.data || []);
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch, contactId, tr]);

  useEffect(() => {
    void load();
  }, [load]);

  async function quickPatch(patch: Partial<CrmContact>) {
    if (!activeWorkspace || !contact) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  async function addActivity() {
    if (!activeWorkspace || !contact || !logTitle.trim()) return;
    setLogging(true);
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/activities`, {
        method: 'POST',
        body: JSON.stringify({
          activity_type: logType,
          title: logTitle.trim(),
          details: logDetails.trim() || null,
          contact_id: contact.id,
          performed_at: new Date().toISOString(),
          completion_status: logType === 'مهمة' ? 'قيد الانتظار' : 'مكتمل',
        }),
      });
      setLogTitle('');
      setLogDetails('');
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setLogging(false);
    }
  }

  async function changeDealStage(dealId: string, stage: DealStage) {
    if (!activeWorkspace) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/deals/${dealId}`, {
        method: 'PATCH',
        body: JSON.stringify({ deal_stage: stage }),
      });
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  async function transferOwner() {
    if (!activeWorkspace || !contact || !newOwnerId) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}/transfer`, {
        method: 'POST',
        body: JSON.stringify({ new_owner_id: newOwnerId }),
      });
      setTransferOpen(false);
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  async function approvePlan() {
    if (!activeWorkspace || !contact || !contact.plan_details) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}/plan`, {
        method: 'POST',
        body: JSON.stringify({ ...contact.plan_details, is_approved: true }),
      });
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  function confirmDelete() {
    if (!activeWorkspace || !contact) return;
    Alert.alert(tr('حذف العميل', 'Delete Client'), tr('هل أنت متأكد من حذف هذا العميل؟', 'Delete this client permanently?'), [
      { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
      {
        text: tr('حذف', 'Delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}`, { method: 'DELETE' });
            navigation.goBack();
          } catch (e: any) {
            Alert.alert(tr('خطأ', 'Error'), e.message);
          }
        },
      },
    ]);
  }

  async function savePackage(approveNow: boolean) {
    if (!activeWorkspace || !contact) return;
    if (!pkgName.trim() || !(Number(pkgPrice) > 0)) {
      Alert.alert(tr('تنبيه', 'Required'), tr('يرجى إدخال اسم الباكيدج والسعر', 'Please enter package name and price'));
      return;
    }
    setSavingPkg(true);
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/contacts/${contact.id}/plan`, {
        method: 'POST',
        body: JSON.stringify({
          ...(plan || {}),
          plan_name: pkgName.trim(),
          price: Number(pkgPrice),
          is_approved: approveNow,
        }),
      });
      setPackageOpen(false);
      await load();
      Alert.alert(
        tr('تم', 'Success'),
        approveNow ? tr('تم اعتماد وتفعيل الباكيدج', 'Package assigned and approved') : tr('تم حفظ عرض السعر', 'Package proposal saved')
      );
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setSavingPkg(false);
    }
  }

  function openPackageModal() {
    setPkgName(plan?.plan_name || contact?.deal_name || `باقة ${contact?.full_name || ''}`.trim());
    setPkgPrice(
      plan?.price && Number(plan.price) > 0
        ? String(plan.price)
        : contact?.deal_amount && Number(contact.deal_amount) > 0
        ? String(contact.deal_amount)
        : ''
    );
    setPackageOpen(true);
  }

  const timeline = useMemo(() => {
    if (!contact) return [];
    const acts = (contact.activities || []).map((a) => ({
      id: `act-${a.id}`,
      kind:
        a.activity_type === 'مكالمة'
          ? 'calls'
          : a.activity_type === 'اجتماع'
          ? 'meetings'
          : 'notes',
      badge: labelActivityType(a.activity_type),
      title: a.title,
      details: a.details,
      author: a.author_name || 'CRM',
      ts: a.performed_at || a.created_at,
    }));
    const audits = (contact.audit_logs || []).map((l: any) => {
      const action = String(l.action || '').toUpperCase();
      const badge =
        action === 'INSERT'
          ? tr('إنشاء', 'CREATED')
          : action === 'UPDATE'
          ? tr('تعديل', 'UPDATED')
          : action === 'DELETE'
          ? tr('حذف', 'DELETED')
          : action || tr('تدقيق', 'AUDIT');

      const nv = l.new_values && typeof l.new_values === 'object' ? l.new_values : null;
      const ov = l.old_values && typeof l.old_values === 'object' ? l.old_values : null;

      let title = tr('تحديث بيانات العميل', 'Lead Record Updated');
      let details = '';

      if (action === 'INSERT') {
        title = tr('تسجيل العميل في النظام', 'Lead Created in CRM');
        const parts: string[] = [];
        if (nv?.full_name) parts.push(`${tr('الاسم:', 'Name:')} ${nv.full_name}`);
        if (nv?.business_name) parts.push(`${tr('المنشأة:', 'Org:')} ${nv.business_name}`);
        if (nv?.city) parts.push(`${tr('المدينة:', 'City:')} ${nv.city}`);
        if (nv?.lead_status) parts.push(`${tr('الحالة:', 'Status:')} ${labelLeadStatus(nv.lead_status)}`);
        details = parts.join(' • ');
      } else if (action === 'UPDATE' && nv) {
        const fieldLabels: Record<string, [string, string]> = {
          lead_status: ['حالة العميل', 'Lead Status'],
          activity_status: ['حالة النشاط', 'Activity Status'],
          meeting_status: ['حالة الاجتماع', 'Meeting Status'],
          full_name: ['الاسم', 'Name'],
          phone_number: ['الهاتف', 'Phone'],
          business_name: ['المنشأة', 'Organization'],
          deal_amount: ['سعر الباكيدج', 'Package Price'],
          deal_name: ['اسم الباكيدج', 'Package Name'],
          city: ['المدينة', 'City'],
          contact_owner_id: ['المسؤول', 'Owner'],
        };
        const changes: string[] = [];
        for (const [k, labelPair] of Object.entries(fieldLabels)) {
          if (nv[k] !== undefined && (!ov || ov[k] !== nv[k])) {
            let val = nv[k];
            if (k === 'lead_status') val = labelLeadStatus(String(val));
            else if (k === 'activity_status') val = labelActivityStatus(String(val));
            else if (k === 'meeting_status') val = labelMeetingStatus(String(val));
            else if (k === 'deal_amount') val = fmtCurrency(val);
            changes.push(`${tr(labelPair[0], labelPair[1])}: ${val ?? '—'}`);
          }
        }
        details = changes.length > 0 ? changes.join(' • ') : tr('تم تحديث بيانات العميل', 'Contact details updated');
      } else if (action === 'DELETE') {
        title = tr('حذف السجل', 'Record Deleted');
      }

      return {
        id: `aud-${l.id}`,
        kind: 'audit',
        badge,
        title,
        details,
        author: l.actor_name || 'System',
        ts: l.created_at,
      };
    });
    return [...acts, ...audits]
      .filter((i) => feedFilter === 'all' || i.kind === feedFilter)
      .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  }, [contact, feedFilter, labelActivityType]);

  if (loading || !contact) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={tr('بروفايل العميل', 'Client Profile')} onBack={() => navigation.goBack()} />
        <LoadingView />
      </View>
    );
  }

  const cleanPhone = (contact.whatsapp_number || contact.phone_number || '').replace(/[^\d]/g, '');
  const plan = contact.plan_details;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={contact.full_name}
        subtitle={contact.lead_id || contact.business_name || tr('بروفايل العميل', 'Client Profile')}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 36 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
      >
        {/* Action Bar */}
        <Card>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Badge label={labelLeadStatus(contact.lead_status)} tone="amber" />
            <Text style={{ color: colors.muted, fontSize: 11 }}>{fmtDate(contact.created_at, true)}</Text>
          </View>

          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, flexWrap: 'wrap' }}>
            {contact.phone_number ? (
              <TouchableOpacity
                onPress={() => void Linking.openURL(`tel:${contact.phone_number}`)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.surfaceAlt,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
              >
                <Ionicons name="call" size={15} color={colors.emerald} />
                <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>{tr('اتصال', 'Call')}</Text>
              </TouchableOpacity>
            ) : null}

            {cleanPhone ? (
              <TouchableOpacity
                onPress={() => void Linking.openURL(`https://wa.me/${cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone}`)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.emeraldBg,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
              >
                <Ionicons name="logo-whatsapp" size={15} color={colors.emerald} />
                <Text style={{ color: colors.emerald, fontSize: 12, fontWeight: '700' }}>{tr('واتساب', 'WhatsApp')}</Text>
              </TouchableOpacity>
            ) : null}

            {!isSales ? (
              <TouchableOpacity
                onPress={() => setTransferOpen(true)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.blueBg,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
              >
                <Ionicons name="swap-horizontal" size={15} color={colors.blue} />
                <Text style={{ color: colors.blue, fontSize: 12, fontWeight: '700' }}>{tr('نقل المسؤول', 'Transfer')}</Text>
              </TouchableOpacity>
            ) : null}

            {!isSales ? (
              <TouchableOpacity
                onPress={confirmDelete}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.roseBg,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
              >
                <Ionicons name="trash-outline" size={15} color={colors.rose} />
                <Text style={{ color: colors.rose, fontSize: 12, fontWeight: '700' }}>{tr('حذف', 'Delete')}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Card>

        {/* Live Status Selectors */}
        <Card>
          <SelectField
            label={tr('حالة العميل (Lead Status)', 'Lead Status')}
            value={contact.lead_status}
            onSelect={(v) => void quickPatch({ lead_status: v as LeadStatus })}
            options={LEAD_STATUSES.map((s) => ({ value: s, label: labelLeadStatus(s) }))}
          />
          <SelectField
            label={tr('حالة النشاط (Activity Status)', 'Activity Status')}
            value={contact.activity_status || 'معاودة الاتصال'}
            onSelect={(v) => void quickPatch({ activity_status: v })}
            options={ACTIVITY_STATUSES.map((s) => ({ value: s, label: labelActivityStatus(s) }))}
          />
          <SelectField
            label={tr('حالة الاجتماع (Meeting Status)', 'Meeting Status')}
            value={contact.meeting_status || 'محجوز'}
            onSelect={(v) => void quickPatch({ meeting_status: v as MeetingStatus })}
            options={MEETING_STATUSES.map((s) => ({ value: s, label: labelMeetingStatus(s) }))}
          />
          <Text style={{ color: colors.muted, fontSize: 11, textAlign: ar ? 'right' : 'left' }}>
            {tr('المسؤول الحالي:', 'Contact Owner:')} {contact.owner_name || tr('غير محدد', 'Unassigned')} • {tr('بواسطة:', 'Created by:')} {contact.creator_name || 'Tungsten'}
          </Text>
        </Card>

        {/* Active Plan Card */}
        {plan ? (
          <Card style={{ backgroundColor: '#0F172A', borderColor: '#334155' }}>
            <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ color: '#FBBF24', fontSize: 12, fontWeight: '800' }}>
                {plan.is_approved ? tr('الخطة المعتمدة', 'Approved Plan') : tr('عرض السعر المقترح', 'Proposed Package')}
              </Text>
              <Badge label={plan.is_approved ? tr('معتمدة', 'Approved') : tr('قيد المراجعة', 'Pending')} tone={plan.is_approved ? 'emerald' : 'amber'} />
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', textAlign: ar ? 'right' : 'left' }}>
              {plan.plan_name}
            </Text>
            <Text style={{ color: '#FBBF24', fontSize: 20, fontWeight: '900', marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
              {fmtCurrency(plan.price)}
            </Text>
            {plan.services && plan.services.length > 0 ? (
              <View style={{ marginTop: 10, gap: 4 }}>
                {plan.services.map((s, idx) => (
                  <Text key={s.id || idx} style={{ color: '#CBD5E1', fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
                    • {s.title} ({fmtNum(s.quantity)}×)
                  </Text>
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                onPress={openPackageModal}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: '#475569',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#E2E8F0', fontSize: 12, fontWeight: '700' }}>
                  {tr('تعديل السعر / الباكيدج', 'Edit Package / Price')}
                </Text>
              </TouchableOpacity>
            </View>
            {!plan.is_approved ? (
              <PrimaryButton
                label={tr('اعتماد وتفعيل الخطة الآن', 'Approve & Activate Plan')}
                onPress={() => void approvePlan()}
                tone="emerald"
                icon="checkmark-circle"
                style={{ marginTop: 8 }}
              />
            ) : null}
          </Card>
        ) : (
          <Card>
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginBottom: 10 }}>
              {tr('لم يحدد أي باكيدج لهذا العميل بعد', 'No package set for this client yet')}
            </Text>
            <PrimaryButton
              label={tr('+ تحديد واعتماد باكيدج / سعر', '+ Assign & Approve Package')}
              onPress={openPackageModal}
              icon="pricetag"
            />
          </Card>
        )}

        {/* Contact & Business Details */}
        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('بيانات التواصل والمنشأة', 'Contact & Organization Info')}
          </Text>
          {[
            [tr('الهاتف الأساسي', 'Phone'), contact.phone_number],
            [tr('واتساب', 'WhatsApp'), contact.whatsapp_number],
            [tr('البريد الإلكتروني', 'Email'), contact.email],
            [tr('المسمى الوظيفي', 'Job Title'), contact.job_title],
            [tr('النشاط / العيادة', 'Business / Clinic'), contact.business_name],
            [tr('التخصص الطبي', 'Medical Specialty'), contact.medical_specialty],
            [tr('المدينة / الحي', 'City / District'), [contact.city, contact.district].filter(Boolean).join(' - ')],
            [tr('منصة المصدر', 'Source Platform'), contact.source_platform],
            [tr('معرف الإعلان', 'Ad ID'), contact.ad_id],
          ].map(([k, v], i) => (
            <View
              key={i}
              style={{
                flexDirection: ar ? 'row-reverse' : 'row',
                justifyContent: 'space-between',
                paddingVertical: 6,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <Text style={{ color: colors.muted, fontSize: 12 }}>{k}</Text>
              <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>{v || '—'}</Text>
            </View>
          ))}
        </Card>

        {/* Associated Deals */}
        {contact.deals && contact.deals.length > 0 ? (
          <Card>
            <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
              {tr('الباكيدج والصفقات', 'Packages & Deals')}
            </Text>
            {contact.deals.map((d) => (
              <View key={d.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800' }}>{d.deal_name}</Text>
                  <Text style={{ color: colors.emerald, fontSize: 12, fontWeight: '800' }}>
                    {Number(d.deal_amount) > 0 ? fmtCurrency(d.deal_amount) : tr('لم يحدد أي باكيدج', 'No package set')}
                  </Text>
                </View>
                <View style={{ marginTop: 8 }}>
                  <SelectField
                    label={tr('مرحلة الصفقة', 'Deal Stage')}
                    value={d.deal_stage}
                    onSelect={(v) => void changeDealStage(d.id, v as DealStage)}
                    options={ALL_DEAL_STAGES.map((st) => ({ value: st, label: labelDealStage(st) }))}
                  />
                </View>
              </View>
            ))}
          </Card>
        ) : null}

        {/* Quick Activity Logger */}
        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('تسجيل نشاط فوري', 'Quick Activity Logger')}
          </Text>
          <PillRow
            selected={logType}
            onSelect={(k) => setLogType(k as ActivityType)}
            items={[
              { key: 'ملاحظة', label: tr('ملاحظة', 'Note') },
              { key: 'مكالمة', label: tr('مكالمة', 'Call') },
              { key: 'اجتماع', label: tr('اجتماع', 'Meeting') },
              { key: 'مهمة', label: tr('مهمة', 'Task') },
            ]}
          />
          <View style={{ height: 10 }} />
          <InputField
            label={tr('العنوان *', 'Title *')}
            value={logTitle}
            onChangeText={setLogTitle}
            placeholder={tr('ملخص الملاحظة أو المكالمة...', 'Summary...')}
          />
          <InputField
            label={tr('تفاصيل إضافية', 'Details')}
            value={logDetails}
            onChangeText={setLogDetails}
            multiline
          />
          <PrimaryButton
            label={tr('حفظ النشاط', 'Save Activity')}
            onPress={addActivity}
            loading={logging}
            icon="add-circle"
          />
        </Card>

        {/* Timeline */}
        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('السجل الزمني للعميل', 'Activity & Audit Timeline')} ({fmtNum(timeline.length)})
          </Text>
          <PillRow
            selected={feedFilter}
            onSelect={(k) => setFeedFilter(k as any)}
            items={[
              { key: 'all', label: tr('الكل', 'All') },
              { key: 'notes', label: tr('ملاحظات', 'Notes') },
              { key: 'calls', label: tr('مكالمات', 'Calls') },
              { key: 'meetings', label: tr('اجتماعات', 'Meetings') },
              { key: 'audit', label: tr('التدقيق', 'Audit') },
            ]}
          />
          <View style={{ marginTop: 10, gap: 8 }}>
            {timeline.length === 0 ? (
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 12 }}>
                {tr('لا توجد أحداث مسجلة بعد', 'No timeline events yet')}
              </Text>
            ) : (
              timeline.map((item) => (
                <View
                  key={item.id}
                  style={{
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: 12,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Badge label={item.badge} tone="amber" />
                    <Text style={{ color: colors.muted, fontSize: 10 }}>{fmtDate(item.ts, true)}</Text>
                  </View>
                  <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 6, textAlign: ar ? 'right' : 'left' }}>
                    {item.title}
                  </Text>
                  {item.details ? (
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3, textAlign: ar ? 'right' : 'left' }}>
                      {item.details}
                    </Text>
                  ) : null}
                </View>
              ))
            )}
          </View>
        </Card>
      </ScrollView>

      <ModalSheet visible={packageOpen} title={tr('تحديد واعتماد باقة للعميل', 'Assign & Approve Package')} onClose={() => setPackageOpen(false)}>
        <InputField
          label={tr('اسم الباكيدج *', 'Package Name *')}
          value={pkgName}
          onChangeText={setPkgName}
          placeholder={tr('مثال: باقة النمو / باقة احترافية', 'e.g. Growth / Pro Package')}
        />
        <InputField
          label={tr('سعر الباكيدج (ج.م) *', 'Package Price (EGP) *')}
          value={pkgPrice}
          onChangeText={setPkgPrice}
          keyboardType="numeric"
          placeholder="25000"
        />
        <View style={{ gap: 8 }}>
          <PrimaryButton
            label={tr('اعتماد وتفعيل الباكيدج الآن', 'Assign & Approve Package')}
            onPress={() => void savePackage(true)}
            loading={savingPkg}
            tone="emerald"
            icon="checkmark-circle"
          />
          <PrimaryButton
            label={tr('حفظ كعرض سعر مقترح', 'Save as Proposal')}
            onPress={() => void savePackage(false)}
            loading={savingPkg}
            icon="document-text"
          />
        </View>
      </ModalSheet>

      <ModalSheet visible={transferOpen} title={tr('نقل مسؤولية العميل', 'Transfer Ownership')} onClose={() => setTransferOpen(false)}>
        <SelectField
          label={tr('المسؤول الجديد', 'New Owner')}
          value={newOwnerId}
          onSelect={setNewOwnerId}
          options={members.map((m) => ({ value: m.user_id, label: `${m.full_name || m.email} (${m.role})` }))}
        />
        <PrimaryButton label={tr('تأكيد النقل', 'Confirm Transfer')} onPress={transferOwner} icon="swap-horizontal" />
      </ModalSheet>
    </View>
  );
}
