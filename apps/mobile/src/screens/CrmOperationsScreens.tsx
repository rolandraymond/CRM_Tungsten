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
  SelectField,
} from '../components/UI';
import type { CrmActivity, MeetingStatus, WorkspaceMember } from '../types';
import { MEETING_STATUSES } from '../types';

/* ============================================================================
 * 1. ACTIVITIES & TASKS SCREEN
 * ========================================================================== */
export function CrmActivitiesScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtDate, labelActivityType, labelCompletionStatus } = useApp();
  const [items, setItems] = useState<CrmActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [addOpen, setAddOpen] = useState(false);
  const [newType, setNewType] = useState('مكالمة');
  const [newTitle, setNewTitle] = useState('');
  const [newDetails, setNewDetails] = useState('');

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ data: CrmActivity[] }>(`/api/crm/workspaces/${activeWorkspace.id}/activities`);
      setItems(res.data || []);
    } catch (e) {
      console.warn('[Activities]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((a) => typeFilter === 'all' || a.activity_type === typeFilter);
  }, [items, typeFilter]);

  async function toggleDone(act: CrmActivity) {
    if (!activeWorkspace) return;
    const next = act.completion_status === 'مكتمل' ? 'قيد الانتظار' : 'مكتمل';
    await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/activities/${act.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completion_status: next }),
    });
    void load();
  }

  async function createActivity() {
    if (!activeWorkspace || !newTitle.trim()) return;
    await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/activities`, {
      method: 'POST',
      body: JSON.stringify({
        activity_type: newType,
        title: newTitle.trim(),
        details: newDetails.trim() || null,
        completion_status: 'قيد الانتظار',
        performed_at: new Date().toISOString(),
      }),
    });
    setNewTitle('');
    setNewDetails('');
    setAddOpen(false);
    void load();
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('الأنشطة والمهام', 'Activities & Tasks')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightAction={
          <TouchableOpacity
            onPress={() => setAddOpen(true)}
            style={{ backgroundColor: colors.brandDark, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 }}
          >
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ نشاط', '+ Add')}</Text>
          </TouchableOpacity>
        }
      />

      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        <PillRow
          selected={typeFilter}
          onSelect={setTypeFilter}
          items={[
            { key: 'all', label: tr('الكل', 'All') },
            { key: 'مكالمة', label: labelActivityType('مكالمة') },
            { key: 'اجتماع', label: labelActivityType('اجتماع') },
            { key: 'ملاحظة', label: labelActivityType('ملاحظة') },
            { key: 'مهمة', label: labelActivityType('مهمة') },
            { key: 'متابعة', label: labelActivityType('متابعة') },
          ]}
        />
      </View>

      {loading && items.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={<EmptyState icon="checkbox-outline" title={tr('لا توجد أنشطة', 'No activities')} />}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Badge label={labelActivityType(item.activity_type)} tone="blue" />
                <Badge
                  label={labelCompletionStatus(item.completion_status)}
                  tone={item.completion_status === 'مكتمل' ? 'emerald' : 'amber'}
                />
              </View>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 8, textAlign: ar ? 'right' : 'left' }}>
                {item.title}
              </Text>
              {item.details ? (
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                  {item.details}
                </Text>
              ) : null}
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <Text style={{ color: colors.muted, fontSize: 11 }}>{fmtDate(item.due_date || item.created_at, true)}</Text>
                <TouchableOpacity
                  onPress={() => void toggleDone(item)}
                  style={{ backgroundColor: colors.emeraldBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                >
                  <Text style={{ color: colors.emerald, fontSize: 11, fontWeight: '800' }}>
                    {item.completion_status === 'مكتمل' ? tr('إعادة فتح', 'Reopen') : tr('إكمال', 'Mark Done')}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          )}
        />
      )}

      <ModalSheet visible={addOpen} title={tr('إضافة نشاط جديد', 'New Activity')} onClose={() => setAddOpen(false)}>
        <SelectField
          label={tr('النوع', 'Type')}
          value={newType}
          onSelect={setNewType}
          options={['مكالمة', 'اجتماع', 'ملاحظة', 'مهمة', 'متابعة'].map((t) => ({ value: t, label: labelActivityType(t) }))}
        />
        <InputField label={tr('العنوان *', 'Title *')} value={newTitle} onChangeText={setNewTitle} />
        <InputField label={tr('التفاصيل', 'Details')} value={newDetails} onChangeText={setNewDetails} multiline />
        <PrimaryButton label={tr('حفظ', 'Save')} onPress={() => void createActivity()} icon="checkmark" />
      </ModalSheet>
    </View>
  );
}

/* ============================================================================
 * 2. MEETINGS SCREEN
 * ========================================================================== */
export function CrmMeetingsScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtDate, labelMeetingStatus } = useApp();
  const [items, setItems] = useState<CrmActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ data: CrmActivity[] }>(
        `/api/crm/workspaces/${activeWorkspace.id}/activities?activity_type=اجتماع`
      );
      setItems(res.data || []);
    } catch (e) {
      console.warn('[Meetings]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((m) => statusFilter === 'all' || m.meeting_status === statusFilter);
  }, [items, statusFilter]);

  async function setStatus(id: string, st: MeetingStatus) {
    if (!activeWorkspace) return;
    await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ meeting_status: st }),
    });
    void load();
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('الاجتماعات', 'Meetings')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        <PillRow
          selected={statusFilter}
          onSelect={setStatusFilter}
          items={[
            { key: 'all', label: tr('الكل', 'All') },
            ...MEETING_STATUSES.map((s) => ({ key: s, label: labelMeetingStatus(s) })),
          ]}
        />
      </View>

      {loading && items.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={<EmptyState icon="calendar-outline" title={tr('لا توجد اجتماعات', 'No meetings')} />}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', flex: 1, textAlign: ar ? 'right' : 'left' }}>
                  {item.title}
                </Text>
                <Badge label={labelMeetingStatus(item.meeting_status || 'محجوز')} tone="purple" />
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {fmtDate(item.start_date || item.due_date || item.created_at, true)}
              </Text>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                {MEETING_STATUSES.map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => void setStatus(item.id, st)}
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 5,
                      borderRadius: 8,
                      backgroundColor: item.meeting_status === st ? colors.brandDark : colors.surfaceAlt,
                    }}
                  >
                    <Text style={{ color: item.meeting_status === st ? '#FFF' : colors.ink, fontSize: 11, fontWeight: '700' }}>
                      {labelMeetingStatus(st)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}
        />
      )}
    </View>
  );
}

/* ============================================================================
 * 3. FOLLOW-UPS SCREEN
 * ========================================================================== */
export function CrmFollowUpsScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtDate } = useApp();
  const [items, setItems] = useState<CrmActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'pending' | 'completed'>('pending');

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ data: CrmActivity[] }>(
        `/api/crm/workspaces/${activeWorkspace.id}/activities?activity_type=متابعة`
      );
      setItems(res.data || []);
    } catch (e) {
      console.warn('[FollowUps]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const list = useMemo(() => {
    return items.filter((f) => (tab === 'completed' ? f.completion_status === 'مكتمل' : f.completion_status !== 'مكتمل'));
  }, [items, tab]);

  async function toggle(item: CrmActivity) {
    if (!activeWorkspace) return;
    await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/activities/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completion_status: item.completion_status === 'مكتمل' ? 'قيد الانتظار' : 'مكتمل' }),
    });
    void load();
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('المتابعات', 'Follow-ups')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        <PillRow
          selected={tab}
          onSelect={(k) => setTab(k as any)}
          items={[
            { key: 'pending', label: tr('قيد الانتظار', 'Pending') },
            { key: 'completed', label: tr('المكتملة', 'Completed') },
          ]}
        />
      </View>

      {loading && items.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={<EmptyState icon="time-outline" title={tr('لا توجد متابعات', 'No follow-ups')} />}
          renderItem={({ item }) => (
            <Card>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                {item.title}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                {item.crm_contacts?.full_name ? `${item.crm_contacts.full_name} • ` : ''}
                {fmtDate(item.due_date || item.created_at, true)}
              </Text>
              <PrimaryButton
                label={item.completion_status === 'مكتمل' ? tr('إعادة فتح', 'Reopen') : tr('تمت المتابعة', 'Mark Done')}
                onPress={() => void toggle(item)}
                tone={item.completion_status === 'مكتمل' ? 'secondary' : 'emerald'}
                style={{ marginTop: 10, paddingVertical: 8 }}
              />
            </Card>
          )}
        />
      )}
    </View>
  );
}

/* ============================================================================
 * 4. TEAM MANAGEMENT SCREEN
 * ========================================================================== */
export function CrmTeamScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, isOwner } = useApp();
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('sales');

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ data: WorkspaceMember[] }>(`/api/crm/workspaces/${activeWorkspace.id}/members`);
      setMembers(res.data || []);
    } catch (e) {
      console.warn('[Team]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addMember() {
    if (!activeWorkspace || !email.trim() || !password) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/members`, {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          full_name: fullName.trim() || email.split('@')[0],
          role,
        }),
      });
      setEmail('');
      setPassword('');
      setFullName('');
      setAddOpen(false);
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('إدارة الفريق', 'Team Management')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightAction={
          isOwner ? (
            <TouchableOpacity
              onPress={() => setAddOpen(true)}
              style={{ backgroundColor: colors.brandDark, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 }}
            >
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('+ عضو', '+ Member')}</Text>
            </TouchableOpacity>
          ) : null
        }
      />

      {loading && members.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={members}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={<EmptyState icon="people-outline" title={tr('لا يوجد أعضاء', 'No team members')} />}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                    {item.full_name || item.email}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>{item.email}</Text>
                </View>
                <Badge label={item.role} tone="amber" />
              </View>
            </Card>
          )}
        />
      )}

      <ModalSheet visible={addOpen} title={tr('إضافة عضو جديد', 'Add Team Member')} onClose={() => setAddOpen(false)}>
        <InputField label={tr('الاسم بالكامل', 'Full Name')} value={fullName} onChangeText={setFullName} />
        <InputField label={tr('البريد الإلكتروني *', 'Email *')} value={email} onChangeText={setEmail} keyboardType="email-address" />
        <InputField label={tr('كلمة المرور *', 'Password *')} value={password} onChangeText={setPassword} secureTextEntry />
        <SelectField
          label={tr('الدور', 'Role')}
          value={role}
          onSelect={setRole}
          options={[
            { value: 'sales', label: 'Sales Rep' },
            { value: 'manager', label: 'Manager' },
            { value: 'owner', label: 'Owner' },
          ]}
        />
        <PrimaryButton label={tr('إضافة العضو', 'Add Member')} onPress={() => void addMember()} icon="person-add" />
      </ModalSheet>
    </View>
  );
}

/* ============================================================================
 * 5. ANALYTICS SCREEN
 * ========================================================================== */
export function CrmAnalyticsScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtNum, fmtCurrency } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/analytics`);
      setData(res);
    } catch (e) {
      console.warn('[Analytics]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={tr('التقارير والتحليلات', 'Reports & Analytics')} onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} />
        <LoadingView />
      </View>
    );
  }

  const platforms: Record<string, { total: number; converted: number }> = data?.platforms || {};
  const reps: any[] = data?.repPerformance || [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('التقارير والتحليلات', 'Reports & Analytics')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <ScrollView
        contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
      >
        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 10, textAlign: ar ? 'right' : 'left' }}>
            {tr('فاعلية القنوات والمصادر', 'Channels Effectiveness')}
          </Text>
          {Object.keys(platforms).length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>{tr('لا توجد بيانات كافية', 'No data yet')}</Text>
          ) : (
            Object.entries(platforms).map(([plat, st]) => {
              const rate = st.total > 0 ? Math.round((st.converted / st.total) * 100) : 0;
              return (
                <View key={plat} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800' }}>{plat}</Text>
                    <Text style={{ color: colors.brandDark, fontSize: 12, fontWeight: '800' }}>{fmtNum(rate)}%</Text>
                  </View>
                  <View style={{ height: 6, backgroundColor: colors.surfaceAlt, borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
                    <View style={{ width: `${rate}%`, height: '100%', backgroundColor: colors.brandDark }} />
                  </View>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                    {tr('العملاء:', 'Total:')} {fmtNum(st.total)} • {tr('المحولون:', 'Converted:')} {fmtNum(st.converted)}
                  </Text>
                </View>
              );
            })
          )}
        </Card>

        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 10, textAlign: ar ? 'right' : 'left' }}>
            {tr('أداء مسؤولي المبيعات', 'Sales Leaderboard')}
          </Text>
          {reps.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>{tr('لا توجد صفقات مسجلة', 'No deals recorded')}</Text>
          ) : (
            reps.map((r, i) => (
              <View
                key={i}
                style={{
                  flexDirection: ar ? 'row-reverse' : 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View>
                  <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800' }}>{r.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>
                    {tr('الصفقات:', 'Deals:')} {fmtNum(r.dealsCount)} • {tr('الرابحة:', 'Won:')} {fmtNum(r.wonCount)}
                  </Text>
                </View>
                <Text style={{ color: colors.emerald, fontSize: 13, fontWeight: '900' }}>{fmtCurrency(r.wonValue)}</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * 6. SOCIALLENS INTEGRATION SCREEN
 * ========================================================================== */
export function CrmSocialLensScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, apiBaseUrl, ar, colors, tr, fmtDate } = useApp();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ logs: any[] }>(
        `/api/crm/webhooks/sociallens/logs?workspace_id=${activeWorkspace.id}`
      );
      setLogs(res.logs || []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('الربط مع SocialLens', 'SocialLens Integration')}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
        <Card>
          <Badge label={tr('متصل وجاهز', 'Connected')} tone="emerald" />
          <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 8, textAlign: ar ? 'right' : 'left' }}>
            Webhook Endpoint
          </Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{`${apiBaseUrl}/api/webhooks/sociallens`}</Text>
        </Card>

        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('سجل الأحداث المباشر', 'Webhook Logs')}
          </Text>
          {loading ? (
            <LoadingView />
          ) : logs.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 12 }}>
              {tr('لا توجد أحداث مستلمة بعد', 'No webhook events logged yet')}
            </Text>
          ) : (
            logs.map((l) => (
              <View key={l.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                  <Badge label={l.event} tone={l.is_won ? 'emerald' : 'blue'} />
                  <Text style={{ color: colors.muted, fontSize: 10 }}>{fmtDate(l.timestamp, true)}</Text>
                </View>
                <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700', marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                  {l.contact_name || l.lead_id || '—'}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 11, textAlign: ar ? 'right' : 'left' }}>{l.message}</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </View>
  );
}
