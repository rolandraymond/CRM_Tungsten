import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { AppHeader, Badge, Card, LoadingView, StatCard } from '../components/UI';
import { ALL_DEAL_STAGES, type DealStage } from '../types';

export default function CrmDashboardScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtNum, fmtCurrency, fmtDate, labelDealStage, labelActivityType } =
    useApp();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/dashboard`);
      setData(res);
    } catch (e) {
      console.warn('[Dashboard]', e);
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
        <AppHeader title={tr('لوحة التحكم', 'Overview')} />
        <LoadingView />
      </View>
    );
  }

  const metrics = data?.metrics || {};
  const stageDistribution: Record<string, { count: number; total: number }> = data?.stageDistribution || {};
  const meetings: any[] = data?.upcomingMeetings || [];
  const tasks: any[] = data?.pendingTasks || [];
  const activities: any[] = data?.recentActivities || [];

  const stageTone = (stage: DealStage): 'blue' | 'purple' | 'amber' | 'emerald' | 'rose' | 'default' => {
    if (stage === 'مكالمة' || stage === 'زيارة') return 'blue';
    if (stage === 'عرض سعر') return 'purple';
    if (stage === 'عقد') return 'amber';
    if (stage === 'عميل') return 'emerald';
    if (stage === 'خسارة مغلقة' || stage === 'فقدان العميل') return 'rose';
    return 'default';
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={tr('لوحة التحكم', 'Overview')} />
      <ScrollView
        contentContainerStyle={{ padding: 14, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
      >
        {/* KPIs Grid (matches web /dashboard metrics) */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <StatCard
            label={tr('قيمة مسار الصفقات', 'Pipeline Value')}
            value={fmtCurrency(metrics.pipelineValue || 0)}
            hint={tr(`إجمالي ${fmtNum(metrics.totalDeals || 0)} صفقة نشطة`, `Total ${fmtNum(metrics.totalDeals || 0)} active deals`)}
            icon="cash-outline"
            tone="amber"
          />
          <StatCard
            label={tr('الصفقات الرابحة', 'Won Deals Value')}
            value={fmtCurrency(metrics.wonValue || 0)}
            hint={tr(`${fmtNum(metrics.wonDeals || 0)} صفقة مغلقة بنجاح`, `${fmtNum(metrics.wonDeals || 0)} closed won deals`)}
            icon="trophy-outline"
            tone="emerald"
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <StatCard
            label={tr('معدل التحويل', 'Win Rate')}
            value={`${fmtNum(metrics.winRate || 0)}%`}
            hint={tr('من إجمالي الصفقات المحسومة', 'Of all closed deals')}
            icon="trending-up-outline"
            tone="blue"
          />
          <StatCard
            label={tr('إجمالي العملاء المحتملين', 'Total Leads')}
            value={fmtNum(metrics.totalContacts || 0)}
            hint={tr('مسجلين في مساحة العمل', 'Registered in workspace')}
            icon="people-outline"
            tone="purple"
          />
        </View>

        {/* Quick Navigation Pills */}
        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, flexWrap: 'wrap' }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Pipeline')}
            style={{
              backgroundColor: colors.brandDark,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
              {tr('العملاء المحتملون', 'Leads Pipeline')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Deals')}
            style={{
              backgroundColor: colors.emerald,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
              {tr('الصفقات المعتمدة (Won Deals)', 'Won Deals')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Analytics')}
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '800' }}>
              {tr('التقارير', 'Analytics')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 8-Stage Deal Pipeline Breakdown */}
        <Card>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                {tr('مراحل الصفقات (Deal Pipeline)', 'Deal Pipeline')}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 11, textAlign: ar ? 'right' : 'left', marginTop: 2 }}>
                {tr('توزيع الصفقات على المراحل المعتمدة', 'Distribution of deals across pipeline stages')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Deals')}>
              <Text style={{ color: colors.brandDark, fontSize: 12, fontWeight: '800' }}>
                {tr('فتح الصفقات المعتمدة ↗', 'Open Won Deals ↗')}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ALL_DEAL_STAGES.map((stage) => {
              const info = stageDistribution[stage] || { count: 0, total: 0 };
              return (
                <View
                  key={stage}
                  style={{
                    width: '48.5%',
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 10,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Badge label={labelDealStage(stage)} tone={stageTone(stage)} />
                  </View>
                  <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900', textAlign: ar ? 'right' : 'left' }}>
                    {fmtNum(info.count || 0)}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700', textAlign: ar ? 'right' : 'left' }}>
                    {fmtCurrency(info.total || 0)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Upcoming Meetings */}
        <Card>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>
              {tr('الاجتماعات القادمة', 'Upcoming Meetings')}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Meetings')}>
              <Text style={{ color: colors.brandDark, fontSize: 12, fontWeight: '700' }}>{tr('عرض الكل', 'View All')}</Text>
            </TouchableOpacity>
          </View>
          {meetings.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>
              {tr('لا توجد اجتماعات قادمة', 'No upcoming meetings')}
            </Text>
          ) : (
            meetings.slice(0, 4).map((m) => (
              <View key={m.id} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700', textAlign: ar ? 'right' : 'left' }}>
                  {m.title}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 11, textAlign: ar ? 'right' : 'left', marginTop: 2 }}>
                  {fmtDate(m.start_date || m.due_date, true)}
                </Text>
              </View>
            ))
          )}
        </Card>

        {/* Pending Tasks */}
        <Card>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>
              {tr('المهام والمتابعات المعلقة', 'Pending Tasks')}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('FollowUps')}>
              <Text style={{ color: colors.brandDark, fontSize: 12, fontWeight: '700' }}>{tr('عرض الكل', 'View All')}</Text>
            </TouchableOpacity>
          </View>
          {tasks.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>
              {tr('لا توجد مهام معلقة', 'No pending tasks')}
            </Text>
          ) : (
            tasks.slice(0, 4).map((t) => (
              <View key={t.id} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700', textAlign: ar ? 'right' : 'left' }}>
                  {t.title}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 11, textAlign: ar ? 'right' : 'left', marginTop: 2 }}>
                  {fmtDate(t.due_date, true)}
                </Text>
              </View>
            ))
          )}
        </Card>

        {/* Recent Activities */}
        <Card>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 8, textAlign: ar ? 'right' : 'left' }}>
            {tr('أحدث الأنشطة', 'Recent Activities')}
          </Text>
          {activities.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>
              {tr('لا توجد أنشطة حديثة', 'No recent activities')}
            </Text>
          ) : (
            activities.slice(0, 5).map((a) => (
              <View key={a.id} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge label={labelActivityType(a.activity_type)} tone="blue" />
                  <Text style={{ color: colors.muted, fontSize: 10 }}>{fmtDate(a.created_at, true)}</Text>
                </View>
                <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700', marginTop: 4, textAlign: ar ? 'right' : 'left' }}>
                  {a.title}
                </Text>
              </View>
            ))
          )}
        </Card>

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}
