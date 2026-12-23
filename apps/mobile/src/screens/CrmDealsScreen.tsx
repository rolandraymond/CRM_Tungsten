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
  SelectField,
} from '../components/UI';
import { WON_DEAL_STAGES, type CrmDeal, type DealStage } from '../types';

export default function CrmDealsScreen({ navigation }: { navigation: any }) {
  const { activeWorkspace, apiFetch, ar, colors, tr, fmtNum, fmtCurrency, fmtDate, labelDealStage } = useApp();

  const [deals, setDeals] = useState<CrmDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [detailDeal, setDetailDeal] = useState<CrmDeal | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await apiFetch<{ data: CrmDeal[] }>(`/api/crm/workspaces/${activeWorkspace.id}/deals`);
      setDeals(res.data || []);
    } catch (e) {
      console.warn('[Deals]', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeWorkspace, apiFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const wonDeals = useMemo(() => {
    return deals.filter((d) => {
      if (!WON_DEAL_STAGES.includes(d.deal_stage)) return false;
      if (stageFilter !== 'all' && d.deal_stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${d.deal_name} ${d.company_name || ''} ${(d.contacts || []).map((c) => c.full_name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deals, stageFilter, search]);

  const totalValue = useMemo(() => wonDeals.reduce((acc, d) => acc + (Number(d.deal_amount) || 0), 0), [wonDeals]);

  async function updateStage(dealId: string, stage: string) {
    if (!activeWorkspace) return;
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/deals/${dealId}/stage`, {
        method: 'POST',
        body: JSON.stringify({ stage }),
      });
      void load();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    }
  }

  function returnToLead(deal: CrmDeal) {
    Alert.alert(
      tr('إرجاع لليد', 'Return to Lead'),
      tr('هل تريد إرجاع هذا العميل إلى مسار العملاء المحتملين؟', 'Return this client to Leads Pipeline?'),
      [
        { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
        { text: tr('إرجاع', 'Return'), onPress: () => void updateStage(deal.id, 'return_to_lead') },
      ]
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={tr('الصفقات المعتمدة (Won Deals)', 'Won Deals')}
        subtitle={`${fmtNum(wonDeals.length)} ${tr('صفقة', 'deals')} • ${fmtCurrency(totalValue)}`}
        rightAction={
          <TouchableOpacity
            onPress={() => setCreateOpen(true)}
            style={{
              backgroundColor: colors.emerald,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>{tr('صفقة', 'Deal')}</Text>
          </TouchableOpacity>
        }
      />

      <View style={{ paddingHorizontal: 14, paddingTop: 10, gap: 8 }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={tr('بحث بالصفقة أو العميل...', 'Search deal or client...')}
        />
        <PillRow
          selected={stageFilter}
          onSelect={setStageFilter}
          items={[
            { key: 'all', label: tr('الكل', 'All') },
            ...WON_DEAL_STAGES.map((st) => ({ key: st, label: labelDealStage(st) })),
          ]}
        />
      </View>

      {loading && deals.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={wonDeals}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          ListEmptyComponent={
            <EmptyState
              icon="trophy-outline"
              title={tr('لا توجد صفقات معتمدة', 'No won deals yet')}
              subtitle={tr('عند تحويل أي ليد إلى عقد أو تم الفوز سيظهر هنا', 'Converted leads appear here')}
            />
          }
          renderItem={({ item }) => {
            const firstContact = item.contacts?.[0];
            const amt = Number(item.deal_amount || 0);
            return (
              <Card onPress={() => setDetailDeal(item)}>
                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                      {item.deal_name}
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2, textAlign: ar ? 'right' : 'left' }}>
                      {firstContact?.full_name || item.company_name || '—'}
                    </Text>
                  </View>
                  <Badge
                    label={labelDealStage(item.deal_stage)}
                    tone={item.deal_stage === 'عميل' ? 'emerald' : item.deal_stage === 'عقد' ? 'amber' : 'rose'}
                  />
                </View>

                <View
                  style={{
                    flexDirection: ar ? 'row-reverse' : 'row',
                    justifyContent: 'space-between',
                    marginTop: 10,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }}
                >
                  <Text style={{ color: amt > 0 ? colors.brandDark : colors.muted, fontSize: 13, fontWeight: '900' }}>
                    {amt > 0 ? fmtCurrency(amt) : tr('لم يحدد أي باكيدج', 'No package set')}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>{fmtDate(item.closing_date || item.created_at)}</Text>
                </View>

                <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  {firstContact?.id ? (
                    <TouchableOpacity
                      onPress={() => navigation.navigate('ContactDetail', { contactId: firstContact.id })}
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
                      <Ionicons name="person-outline" size={14} color={colors.brandDark} />
                      <Text style={{ color: colors.brandDark, fontSize: 11, fontWeight: '800' }}>
                        {tr('البروفايل', 'Profile')}
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    onPress={() => {
                      Alert.alert(tr('تغيير المرحلة', 'Change Stage'), item.deal_name, [
                        ...WON_DEAL_STAGES.map((st) => ({
                          text: labelDealStage(st),
                          onPress: () => void updateStage(item.id, st),
                        })),
                        { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
                      ]);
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
                    <Ionicons name="swap-horizontal" size={14} color={colors.ink} />
                    <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>
                      {tr('المرحلة', 'Stage')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => returnToLead(item)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: colors.blueBg,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 9,
                    }}
                  >
                    <Ionicons name="return-up-back" size={14} color={colors.blue} />
                    <Text style={{ color: colors.blue, fontSize: 11, fontWeight: '700' }}>
                      {tr('إرجاع لليد', 'Return to Lead')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </Card>
            );
          }}
        />
      )}

      {/* Deal Detail Sheet */}
      <ModalSheet
        visible={Boolean(detailDeal)}
        title={detailDeal?.deal_name || ''}
        onClose={() => setDetailDeal(null)}
      >
        {detailDeal ? (
          <View style={{ gap: 10 }}>
            <Badge label={labelDealStage(detailDeal.deal_stage)} tone="amber" />
            <Text style={{ color: colors.brandDark, fontSize: 20, fontWeight: '900', textAlign: ar ? 'right' : 'left' }}>
              {Number(detailDeal.deal_amount || 0) > 0
                ? fmtCurrency(detailDeal.deal_amount)
                : tr('لم يحدد أي باكيدج', 'No package set')}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
              {tr('الشركة:', 'Company:')} {detailDeal.company_name || '—'}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
              {tr('تاريخ الإغلاق:', 'Close Date:')} {fmtDate(detailDeal.closing_date)}
            </Text>
            {detailDeal.description ? (
              <Card style={{ backgroundColor: colors.surfaceAlt }}>
                <Text style={{ color: colors.ink, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
                  {detailDeal.description.replace(/__PLAN_JSON__:[^\n]+/, '').trim() || tr('خطة مخصصة', 'Custom Package')}
                </Text>
              </Card>
            ) : null}
          </View>
        ) : null}
      </ModalSheet>

      <CreateDealModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          void load();
        }}
      />
    </View>
  );
}

function CreateDealModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { activeWorkspace, apiFetch, tr, labelDealStage } = useApp();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('0');
  const [stage, setStage] = useState<DealStage>('عقد');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!activeWorkspace || !name.trim()) return;
    setSaving(true);
    try {
      await apiFetch(`/api/crm/workspaces/${activeWorkspace.id}/deals`, {
        method: 'POST',
        body: JSON.stringify({
          deal_name: name.trim(),
          deal_amount: Number(amount) || 0,
          deal_stage: stage,
          currency: 'EGP',
        }),
      });
      setName('');
      setAmount('0');
      onCreated();
    } catch (e: any) {
      Alert.alert(tr('خطأ', 'Error'), e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalSheet visible={visible} title={tr('إضافة صفقة جديدة', 'New Deal')} onClose={onClose}>
      <InputField label={tr('اسم الصفقة *', 'Deal Name *')} value={name} onChangeText={setName} />
      <InputField label={tr('القيمة (ج.م)', 'Amount (EGP)')} value={amount} onChangeText={setAmount} keyboardType="numeric" />
      <SelectField
        label={tr('المرحلة', 'Stage')}
        value={stage}
        onSelect={(v) => setStage(v as DealStage)}
        options={WON_DEAL_STAGES.map((s) => ({ value: s, label: labelDealStage(s) }))}
      />
      <PrimaryButton label={tr('حفظ الصفقة', 'Save Deal')} onPress={save} loading={saving} icon="checkmark" />
    </ModalSheet>
  );
}
