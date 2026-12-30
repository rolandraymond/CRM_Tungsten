import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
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
  StatCard,
} from '../components/UI';

function useClinics() {
  const { apiFetch } = useApp();
  const [clinics, setClinics] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>('');

  const loadClinics = useCallback(async () => {
    try {
      const res = await apiFetch<any>('/api/clinics');
      const list = Array.isArray(res) ? res : res?.data || res?.clinics || [];
      setClinics(list);
      if (list.length > 0 && !selectedClinicId) {
        setSelectedClinicId(list[0].id);
      }
    } catch {
      // ignore
    }
  }, [apiFetch, selectedClinicId]);

  useEffect(() => {
    void loadClinics();
  }, [loadClinics]);

  return { clinics, selectedClinicId, setSelectedClinicId, loadClinics };
}

/* ============================================================================
 * 1. CLINIC OVERVIEW SCREEN
 * ========================================================================== */
export function ClinicOverviewScreen({ navigation }: { navigation: any }) {
  const { apiFetch, ar, colors, tr, fmtNum } = useApp();
  const { clinics, selectedClinicId, setSelectedClinicId } = useClinics();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!selectedClinicId) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch(`/api/dashboard?clinic_id=${encodeURIComponent(selectedClinicId)}`);
      setStats(res);
    } catch (e) {
      console.warn('[ClinicOverview]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiFetch, selectedClinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = stats?.counts || stats || {};

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={tr('نظرة عامة على العيادة', 'Clinic Overview')} />
      <ScrollView
        contentContainerStyle={{ padding: 14, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
      >
        {clinics.length > 1 ? (
          <SelectField
            label={tr('العيادة', 'Clinic')}
            value={selectedClinicId}
            onSelect={setSelectedClinicId}
            options={clinics.map((c) => ({ value: c.id, label: c.name }))}
          />
        ) : null}

        {loading && !stats ? (
          <LoadingView />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <StatCard label={tr('إجمالي العملاء', 'Total Leads')} value={fmtNum(counts.total_leads ?? counts.leads ?? 0)} icon="people-outline" tone="amber" />
              <StatCard label={tr('حجوزات مؤكدة', 'Confirmed Bookings')} value={fmtNum(counts.booked ?? counts.appointments ?? 0)} icon="calendar-outline" tone="emerald" />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <StatCard label={tr('حضروا', 'Attended')} value={fmtNum(counts.attended ?? 0)} icon="checkmark-circle-outline" tone="blue" />
              <StatCard label={tr('المحادثات', 'Conversations')} value={fmtNum(counts.conversations ?? 0)} icon="chatbubbles-outline" tone="purple" />
            </View>

            <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, flexWrap: 'wrap' }}>
              <PrimaryButton label={tr('عملاء العيادة', 'Clinic Leads')} onPress={() => navigation.navigate('ClinicLeads')} icon="people" />
              <PrimaryButton label={tr('تقويم الحجوزات', 'Booking Calendar')} onPress={() => navigation.navigate('BookingCalendar')} tone="secondary" icon="calendar" />
              <PrimaryButton label={tr('المحادثات', 'Chats')} onPress={() => navigation.navigate('Chats')} tone="secondary" icon="chatbubbles" />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * 2. CLINIC LEADS + CREATE LEAD + LEAD DETAIL
 * ========================================================================== */
export function ClinicLeadsScreen({ navigation }: { navigation: any }) {
  const { apiFetch, ar, colors, tr, fmtDate } = useApp();
  const { clinics, selectedClinicId, setSelectedClinicId } = useClinics();

  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);

  const load = useCallback(async () => {
    if (!selectedClinicId) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<any>(`/api/leads?clinic_id=${encodeURIComponent(selectedClinicId)}&page=1&page_size=100`);
      setLeads(res?.items || res?.data || []);
    } catch (e) {
      console.warn('[ClinicLeads]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiFetch, selectedClinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return leads;
    const q = search.trim().toLowerCase();
    return leads.filter((l) => `${l.full_name || ''} ${l.phone || ''}`.toLowerCase().includes(q));
  }, [leads, search]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('عملاء العيادة', 'Clinic Leads')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightAction={
          <TouchableOpacity
            onPress={() => setCreateOpen(true)}
            style={{ backgroundColor: colors.brandDark, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 }}
          >
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ عميل', '+ Lead')}</Text>
          </TouchableOpacity>
        }
      />

      <View style={{ paddingHorizontal: 14, paddingTop: 10, gap: 8 }}>
        {clinics.length > 1 ? (
          <SelectField
            label={tr('العيادة', 'Clinic')}
            value={selectedClinicId}
            onSelect={setSelectedClinicId}
            options={clinics.map((c) => ({ value: c.id, label: c.name }))}
          />
        ) : null}
        <SearchBar value={search} onChangeText={setSearch} placeholder={tr('بحث بالاسم أو الهاتف...', 'Search name or phone...')} />
      </View>

      {loading && leads.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={<EmptyState icon="people-outline" title={tr('لا يوجد عملاء', 'No leads yet')} />}
          renderItem={({ item }) => (
            <Card onPress={() => setSelectedLead(item)}>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>{item.full_name}</Text>
                <Badge label={item.status || 'new'} tone="amber" />
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {item.phone} {item.service_name ? `• ${item.service_name}` : ''}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {fmtDate(item.created_at, true)}
              </Text>
            </Card>
          )}
        />
      )}

      <ClinicCreateLeadModal
        visible={createOpen}
        clinicId={selectedClinicId}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          void load();
        }}
      />

      <ClinicLeadDetailModal
        lead={selectedLead}
        clinicId={selectedClinicId}
        onClose={() => setSelectedLead(null)}
        onUpdated={() => {
          setSelectedLead(null);
          void load();
        }}
      />
    </View>
  );
}

function ClinicCreateLeadModal({
  visible,
  clinicId,
  onClose,
  onCreated,
}: {
  visible: boolean;
  clinicId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { apiFetch, tr } = useApp();
  const [services, setServices] = useState<Array<{ id: string; service_name: string }>>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [source, setSource] = useState('paid_facebook');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible || !clinicId) return;
    void apiFetch<any>(`/api/lead-options?clinic_id=${encodeURIComponent(clinicId)}`)
      .then((res) => {
        const list = res?.services || [];
        setServices(list);
        if (list.length > 0) setServiceId(list[0].id);
      })
      .catch(() => {});
  }, [visible, clinicId, apiFetch]);

  async function save() {
    if (!clinicId || !fullName.trim() || !phone.trim() || !serviceId) {
      Alert.alert(tr('تنبيه', 'Required'), tr('أدخل الاسم والهاتف والخدمة', 'Enter name, phone, and service'));
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          clinic_id: clinicId,
          full_name: fullName.trim(),
          phone: phone.trim(),
          service_id: serviceId,
          source,
          attribution_status: 'unknown',
          notes: notes.trim() || undefined,
        }),
      });
      setFullName('');
      setPhone('');
      setNotes('');
      onCreated();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalSheet visible={visible} title={tr('إضافة عميل للعيادة', 'Add Clinic Lead')} onClose={onClose}>
      <InputField label={tr('الاسم بالكامل *', 'Full Name *')} value={fullName} onChangeText={setFullName} />
      <InputField label={tr('رقم الهاتف *', 'Phone *')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <SelectField
        label={tr('الخدمة *', 'Service *')}
        value={serviceId}
        onSelect={setServiceId}
        options={services.map((s) => ({ value: s.id, label: s.service_name }))}
      />
      <SelectField
        label={tr('المصدر', 'Source')}
        value={source}
        onSelect={setSource}
        options={[
          { value: 'paid_facebook', label: 'Facebook' },
          { value: 'paid_instagram', label: 'Instagram' },
          { value: 'walk_in', label: tr('زيارة مباشرة', 'Walk-in') },
          { value: 'referral', label: tr('ترشيح', 'Referral') },
        ]}
      />
      <InputField label={tr('ملاحظات', 'Notes')} value={notes} onChangeText={setNotes} multiline />
      <PrimaryButton label={tr('حفظ العميل', 'Save Lead')} onPress={() => void save()} loading={saving} icon="checkmark" />
    </ModalSheet>
  );
}

function ClinicLeadDetailModal({
  lead,
  clinicId,
  onClose,
  onUpdated,
}: {
  lead: any;
  clinicId: string;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { apiFetch, tr } = useApp();
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('new');

  useEffect(() => {
    if (lead) setStatus(lead.status || 'new');
  }, [lead]);

  async function updateStatus(nextStatus: string) {
    if (!lead) return;
    setStatus(nextStatus);
    await apiFetch(`/api/leads/${lead.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ clinic_id: clinicId, status: nextStatus }),
    });
    onUpdated();
  }

  async function addNote() {
    if (!lead || !note.trim()) return;
    await apiFetch(`/api/leads/${lead.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ clinic_id: clinicId, note: note.trim() }),
    });
    setNote('');
    onUpdated();
  }

  return (
    <ModalSheet visible={Boolean(lead)} title={lead?.full_name || ''} onClose={onClose}>
      {lead ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontSize: 13, fontWeight: '700' }}>{lead.phone}</Text>
          <SelectField
            label={tr('الحالة', 'Status')}
            value={status}
            onSelect={(v) => void updateStatus(v)}
            options={[
              { value: 'new', label: tr('جديد', 'New') },
              { value: 'contacted', label: tr('تم التواصل', 'Contacted') },
              { value: 'booked', label: tr('محجوز', 'Booked') },
              { value: 'attended', label: tr('حضر', 'Attended') },
              { value: 'cancelled', label: tr('ملغي', 'Cancelled') },
            ]}
          />
          <InputField label={tr('إضافة ملاحظة', 'Add Note')} value={note} onChangeText={setNote} multiline />
          <PrimaryButton label={tr('حفظ الملاحظة', 'Save Note')} onPress={() => void addNote()} icon="chatbox-outline" />
        </View>
      ) : null}
    </ModalSheet>
  );
}

/* ============================================================================
 * 3. CHATS / CONVERSATIONS SCREEN
 * ========================================================================== */
export function ChatsScreen({ navigation }: { navigation: any }) {
  const { apiFetch, ar, colors, tr, fmtDate } = useApp();
  const { clinics, selectedClinicId, setSelectedClinicId } = useClinics();
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeThread, setActiveThread] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [reply, setReply] = useState('');

  const load = useCallback(async () => {
    if (!selectedClinicId) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<any>(`/api/chats/conversations?clinic_id=${encodeURIComponent(selectedClinicId)}&page=1&page_size=50`);
      setThreads(res?.items || res?.data || []);
    } catch {
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, selectedClinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openThread(t: any) {
    setActiveThread(t);
    try {
      const res = await apiFetch<any>(`/api/chats/conversations/${t.id}/messages?clinic_id=${encodeURIComponent(selectedClinicId)}&page=1&page_size=50`);
      setMessages(res?.items || res?.data || []);
    } catch {
      setMessages([]);
    }
  }

  async function sendReply() {
    if (!activeThread || !reply.trim()) return;
    await apiFetch(`/api/chats/conversations/${activeThread.id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ clinic_id: selectedClinicId, body: reply.trim() }),
    });
    setReply('');
    void openThread(activeThread);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('المحادثات', 'Chats')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        {clinics.length > 1 ? (
          <SelectField
            label={tr('العيادة', 'Clinic')}
            value={selectedClinicId}
            onSelect={setSelectedClinicId}
            options={clinics.map((c) => ({ value: c.id, label: c.name }))}
          />
        ) : null}
      </View>

      {loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={threads}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title={tr('لا توجد محادثات', 'No conversations yet')} />}
          renderItem={({ item }) => (
            <Card onPress={() => void openThread(item)}>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>
                  {item.participant_name || item.customer_name || item.platform || 'Chat'}
                </Text>
                <Badge label={item.platform || 'meta'} tone="blue" />
              </View>
              <Text numberOfLines={2} style={{ color: colors.muted, fontSize: 12, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {item.last_message_text || item.last_message || '—'}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {fmtDate(item.last_message_at || item.updated_at, true)}
              </Text>
            </Card>
          )}
        />
      )}

      <ModalSheet
        visible={Boolean(activeThread)}
        title={activeThread?.participant_name || tr('المحادثة', 'Conversation')}
        onClose={() => setActiveThread(null)}
      >
        <View style={{ gap: 8, marginBottom: 12 }}>
          {messages.map((m) => (
            <Card key={m.id} style={{ backgroundColor: m.direction === 'outbound' ? colors.amberBg : colors.surfaceAlt }}>
              <Text style={{ color: colors.ink, fontSize: 13, textAlign: ar ? 'right' : 'left' }}>{m.body || m.text || '—'}</Text>
              <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}>{fmtDate(m.occurred_at || m.created_at, true)}</Text>
            </Card>
          ))}
        </View>
        <InputField label={tr('رد جديد', 'Reply')} value={reply} onChangeText={setReply} multiline />
        <PrimaryButton label={tr('إرسال', 'Send')} onPress={() => void sendReply()} icon="send" />
      </ModalSheet>
    </View>
  );
}

/* ============================================================================
 * 4. BOOKING CALENDAR SCREEN
 * ========================================================================== */
export function BookingCalendarScreen({ navigation }: { navigation: any }) {
  const { apiFetch, ar, colors, tr, fmtDate } = useApp();
  const { clinics, selectedClinicId, setSelectedClinicId } = useClinics();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!selectedClinicId) {
      setLoading(false);
      return;
    }
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await apiFetch<any>(`/api/booking-follow-up/appointments?clinic_id=${encodeURIComponent(selectedClinicId)}&date=${today}`);
      setAppointments(res?.items || res?.appointments || res?.data || []);
    } catch {
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, selectedClinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('تقويم الحجوزات', 'Booking Calendar')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        {clinics.length > 1 ? (
          <SelectField
            label={tr('العيادة', 'Clinic')}
            value={selectedClinicId}
            onSelect={setSelectedClinicId}
            options={clinics.map((c) => ({ value: c.id, label: c.name }))}
          />
        ) : null}
      </View>

      {loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={(i, idx) => i.id || String(idx)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          ListEmptyComponent={<EmptyState icon="calendar-outline" title={tr('لا توجد حجوزات لليوم', 'No appointments for today')} />}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>{item.patient_name || item.lead_name || '—'}</Text>
                <Badge label={item.status || 'booked'} tone="emerald" />
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {fmtDate(item.starts_at || item.scheduled_at, true)}
              </Text>
            </Card>
          )}
        />
      )}
    </View>
  );
}

/* ============================================================================
 * 5. BOOKING SETUP SCREEN (DOCTORS, DEVICES, SERVICES)
 * ========================================================================== */
export function BookingSetupScreen({ navigation }: { navigation: any }) {
  const { apiFetch, ar, colors, tr } = useApp();
  const { clinics, selectedClinicId, setSelectedClinicId } = useClinics();
  const [setup, setSetup] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!selectedClinicId) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<any>(`/api/booking-setup?clinic_id=${encodeURIComponent(selectedClinicId)}`);
      setSetup(res);
    } catch {
      setSetup(null);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, selectedClinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('إعدادات الحجوزات والأطباء', 'Booking Setup')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
        {clinics.length > 1 ? (
          <SelectField
            label={tr('العيادة', 'Clinic')}
            value={selectedClinicId}
            onSelect={setSelectedClinicId}
            options={clinics.map((c) => ({ value: c.id, label: c.name }))}
          />
        ) : null}

        {loading ? (
          <LoadingView />
        ) : (
          <>
            <Card>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
                {tr('الأطباء', 'Doctors')}
              </Text>
              {(setup?.doctors || []).length === 0 ? (
                <Text style={{ color: colors.muted, fontSize: 12 }}>{tr('لا يوجد أطباء مسجلون', 'No doctors configured')}</Text>
              ) : (
                (setup?.doctors || []).map((d: any) => (
                  <Text key={d.id} style={{ color: colors.ink, fontSize: 13, paddingVertical: 4, textAlign: ar ? 'right' : 'left' }}>
                    • {d.full_name || d.name}
                  </Text>
                ))
              )}
            </Card>
            <Card>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
                {tr('الأجهزة والغرف', 'Devices & Rooms')}
              </Text>
              {(setup?.devices || []).length === 0 ? (
                <Text style={{ color: colors.muted, fontSize: 12 }}>{tr('لا توجد أجهزة مسجلة', 'No devices configured')}</Text>
              ) : (
                (setup?.devices || []).map((d: any) => (
                  <Text key={d.id} style={{ color: colors.ink, fontSize: 13, paddingVertical: 4, textAlign: ar ? 'right' : 'left' }}>
                    • {d.device_name || d.name}
                  </Text>
                ))
              )}
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * 6. ADMIN SETUP SCREEN (WORKSPACES & CLINICS)
 * ========================================================================== */
const CLINIC_ROLES = [
  { value: 'moderator', ar: 'مشرف (Moderator)', en: 'Moderator' },
  { value: 'agency_follow_up', ar: 'متابعة الوكالة (Agency follow-up)', en: 'Agency follow-up' },
  { value: 'clinic_customer_service', ar: 'خدمة عملاء العيادة', en: 'Clinic customer service' },
  { value: 'doctor', ar: 'طبيب (Doctor)', en: 'Doctor' },
  { value: 'clinic_manager', ar: 'مدير العيادة (Clinic manager)', en: 'Clinic manager' },
] as const;

export function AdminSetupScreen({ navigation }: { navigation: any }) {
  const { workspaces, apiFetch, ar, colors, tr } = useApp();
  const { clinics } = useClinics();
  const [wsName, setWsName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPass, setOwnerPass] = useState('');
  const [openProvision, setOpenProvision] = useState(false);

  // Clinics Team state (matches web /admin/team)
  const [teamUsers, setTeamUsers] = useState<Array<{ id: string; full_name: string; email: string | null }>>([]);
  const [teamClinics, setTeamClinics] = useState<Array<{ id: string; name: string }>>([]);
  const [memberships, setMemberships] = useState<Array<{ user_id: string; clinic_id: string; role: string; active: boolean }>>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [openNewStaff, setOpenNewStaff] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [roleByClinic, setRoleByClinic] = useState<Record<string, string>>({});
  const [activeByClinic, setActiveByClinic] = useState<Record<string, boolean>>({});
  const [teamBusy, setTeamBusy] = useState(false);

  const loadTeam = useCallback(async () => {
    try {
      const res = await apiFetch<{ data: { users: any[]; clinics: any[]; memberships: any[] } }>('/api/admin/team');
      const d = res?.data;
      if (d) {
        setTeamUsers(d.users || []);
        setTeamClinics(d.clinics || []);
        setMemberships(d.memberships || []);
      }
    } catch (e) {
      console.warn('[AdminSetup Team]', e);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  useEffect(() => {
    if (!selectedUserId) return;
    const nextRoles: Record<string, string> = {};
    const nextActive: Record<string, boolean> = {};
    teamClinics.forEach((c) => {
      const m = memberships.find((x) => x.user_id === selectedUserId && x.clinic_id === c.id);
      nextRoles[c.id] = m?.role || 'clinic_customer_service';
      nextActive[c.id] = m ? Boolean(m.active) : false;
    });
    setRoleByClinic(nextRoles);
    setActiveByClinic(nextActive);
  }, [selectedUserId, teamClinics, memberships]);

  async function createClinicStaff() {
    if (!staffName.trim() || !staffEmail.trim() || staffPass.length < 12) {
      Alert.alert(tr('تنبيه', 'Required'), tr('يرجى إدخال الاسم والإيميل وكلمة مرور لا تقل عن 12 حرفاً', 'Enter name, email, and a 12+ character password'));
      return;
    }
    setTeamBusy(true);
    try {
      const res = await apiFetch<{ data: { id: string } }>('/api/admin/team/users', {
        method: 'POST',
        body: JSON.stringify({
          full_name: staffName.trim(),
          email: staffEmail.trim().toLowerCase(),
          password: staffPass,
        }),
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPass('');
      setOpenNewStaff(false);
      await loadTeam();
      if (res?.data?.id) setSelectedUserId(res.data.id);
      Alert.alert(tr('تم', 'Success'), tr('تم إنشاء حساب الموظف، يمكنك الآن تحديد صلاحيات العيادات', 'Account created. Assign clinic access below.'));
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setTeamBusy(false);
    }
  }

  async function saveMembership(clinicId: string) {
    if (!selectedUserId) return;
    setTeamBusy(true);
    try {
      await apiFetch('/api/admin/team/membership', {
        method: 'PUT',
        body: JSON.stringify({
          user_id: selectedUserId,
          clinic_id: clinicId,
          role: roleByClinic[clinicId] || 'clinic_customer_service',
          active: Boolean(activeByClinic[clinicId]),
        }),
      });
      await loadTeam();
      Alert.alert(tr('تم', 'Saved'), tr('تم حفظ صلاحية العيادة بنجاح', 'Clinic membership saved'));
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setTeamBusy(false);
    }
  }

  function deleteClinicStaff() {
    const user = teamUsers.find((u) => u.id === selectedUserId);
    if (!user) return;
    Alert.alert(
      tr('حذف الحساب من فريق العيادات', 'Delete Clinic Staff Account'),
      tr(`هل أنت متأكد من حذف "${user.full_name || user.email}" من فريق العيادات؟`, `Remove "${user.full_name || user.email}" from clinic team?`),
      [
        { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
        {
          text: tr('حذف', 'Delete'),
          style: 'destructive',
          onPress: async () => {
            setTeamBusy(true);
            try {
              await apiFetch(`/api/admin/team/users/${user.id}`, { method: 'DELETE' });
              setSelectedUserId('');
              await loadTeam();
              Alert.alert(tr('تم', 'Deleted'), tr('تم حذف الحساب من فريق العيادات', 'Account removed from clinic team'));
            } catch (e: any) {
              Alert.alert(tr('خطأ', 'Error'), e.message);
            } finally {
              setTeamBusy(false);
            }
          },
        },
      ]
    );
  }

  async function provisionCompany() {
    if (!wsName.trim() || !ownerEmail.trim() || !ownerPass) return;
    try {
      await apiFetch('/api/crm/workspaces/provision', {
        method: 'POST',
        body: JSON.stringify({
          name: wsName.trim(),
          initialOwnerEmail: ownerEmail.trim(),
          initialOwnerPassword: ownerPass,
        }),
      });
      setWsName('');
      setOwnerEmail('');
      setOwnerPass('');
      setOpenProvision(false);
      Alert.alert(tr('تم', 'Success'), tr('تم تأسيس حساب الشركة بنجاح', 'Company workspace provisioned'));
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('إعدادات المنصة والإدارة', 'Admin Setup')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightAction={
          <TouchableOpacity
            onPress={() => setOpenProvision(true)}
            style={{ backgroundColor: colors.brandDark, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 }}
          >
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ شركة', '+ Workspace')}</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('مساحات العمل (Workspaces)', 'Workspaces')}
          </Text>
          {workspaces.map((w) => (
            <View
              key={w.id}
              style={{
                flexDirection: ar ? 'row-reverse' : 'row',
                justifyContent: 'space-between',
                paddingVertical: 7,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700' }}>{w.name}</Text>
              <Badge label={w.workspace_type} tone="amber" />
            </View>
          ))}
        </Card>

        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('العيادات المسجلة', 'Registered Clinics')}
          </Text>
          {clinics.map((c) => (
            <Text key={c.id} style={{ color: colors.ink, fontSize: 13, paddingVertical: 4, textAlign: ar ? 'right' : 'left' }}>
              • {c.name}
            </Text>
          ))}
        </Card>

        <Card>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>
              {tr('فريق وصلاحيات العيادات', 'Clinics Team & Access')}
            </Text>
            <TouchableOpacity
              onPress={() => setOpenNewStaff(true)}
              style={{ backgroundColor: colors.purple, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 }}
            >
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ موظف عيادة', '+ Clinic Staff')}</Text>
            </TouchableOpacity>
          </View>

          <SelectField
            label={tr('اختر الموظف', 'Select Staff Member')}
            value={selectedUserId}
            onSelect={setSelectedUserId}
            options={[
              { value: '', label: tr('-- اختر موظفاً --', '-- Choose Staff --') },
              ...teamUsers.map((u) => ({ value: u.id, label: `${u.full_name || u.email || u.id} (${u.email || ''})` })),
            ]}
          />

          {selectedUserId ? (
            <View style={{ gap: 10, marginTop: 8 }}>
              {teamClinics.map((c) => {
                const isActive = Boolean(activeByClinic[c.id]);
                return (
                  <View
                    key={c.id}
                    style={{
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: 12,
                      padding: 10,
                      gap: 8,
                    }}
                  >
                    <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800' }}>{c.name}</Text>
                      <TouchableOpacity
                        onPress={() => setActiveByClinic((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                        style={{
                          backgroundColor: isActive ? colors.emeraldBg : colors.surfaceAlt,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{ color: isActive ? colors.emerald : colors.muted, fontSize: 11, fontWeight: '700' }}>
                          {isActive ? tr('مفعل', 'Active') : tr('معطل', 'Inactive')}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <SelectField
                      label={tr('الدور في العيادة', 'Clinic Role')}
                      value={roleByClinic[c.id] || 'clinic_customer_service'}
                      onSelect={(val) => setRoleByClinic((prev) => ({ ...prev, [c.id]: val }))}
                      options={CLINIC_ROLES.map((r) => ({ value: r.value, label: ar ? r.ar : r.en }))}
                    />

                    <PrimaryButton
                      label={tr('حفظ الصلاحية', 'Save Membership')}
                      onPress={() => void saveMembership(c.id)}
                      loading={teamBusy}
                      icon="checkmark"
                    />
                  </View>
                );
              })}

              <TouchableOpacity
                onPress={deleteClinicStaff}
                disabled={teamBusy}
                style={{
                  backgroundColor: colors.roseBg,
                  paddingVertical: 10,
                  borderRadius: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.rose, fontSize: 12, fontWeight: '800' }}>
                  {tr('حذف الحساب من فريق العيادات', 'Delete Account from Clinic Team')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </Card>
      </ScrollView>

      <ModalSheet visible={openNewStaff} title={tr('إنشاء حساب موظف عيادة', 'Create Clinic Staff Account')} onClose={() => setOpenNewStaff(false)}>
        <InputField label={tr('الاسم بالكامل *', 'Full Name *')} value={staffName} onChangeText={setStaffName} />
        <InputField label={tr('البريد الإلكتروني *', 'Email *')} value={staffEmail} onChangeText={setStaffEmail} keyboardType="email-address" />
        <InputField label={tr('كلمة المرور (12 حرفاً على الأقل) *', 'Password (min 12 chars) *')} value={staffPass} onChangeText={setStaffPass} secureTextEntry />
        <PrimaryButton label={tr('إنشاء الحساب', 'Create Account')} onPress={() => void createClinicStaff()} loading={teamBusy} icon="person-add" />
      </ModalSheet>

      <ModalSheet visible={openProvision} title={tr('تأسيس حساب شركة جديد', 'Provision Company Workspace')} onClose={() => setOpenProvision(false)}>
        <InputField label={tr('اسم الشركة *', 'Company Name *')} value={wsName} onChangeText={setWsName} />
        <InputField label={tr('إيميل المالك *', 'Owner Email *')} value={ownerEmail} onChangeText={setOwnerEmail} keyboardType="email-address" />
        <InputField label={tr('كلمة المرور *', 'Password *')} value={ownerPass} onChangeText={setOwnerPass} secureTextEntry />
        <PrimaryButton label={tr('تأسيس الحساب', 'Provision')} onPress={() => void provisionCompany()} icon="checkmark" />
      </ModalSheet>
    </View>
  );
}
