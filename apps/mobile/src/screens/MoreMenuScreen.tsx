import React from 'react';
import { Alert, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { AppHeader, Badge, Card, PrimaryButton, SelectField } from '../components/UI';

export default function MoreMenuScreen({ navigation }: { navigation: any }) {
  const {
    ar,
    colors,
    tr,
    session,
    signOut,
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    isOwner,
    isSales,
    isClinicUser,
    effectiveClinicView,
  } = useApp();

  const items: Array<{
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    screen: string;
    color: string;
    show: boolean;
  }> = [
    { key: 'deals', label: tr('الصفقات المعتمدة (Won Deals)', 'Won Deals'), icon: 'trophy-outline', screen: 'Deals', color: colors.emerald, show: !effectiveClinicView },
    { key: 'companies', label: tr('المنشآت والعيادات والبراندات', 'Companies & Clinics'), icon: 'business-outline', screen: 'Companies', color: colors.purple, show: !effectiveClinicView && isOwner },
    { key: 'activities', label: tr('الأنشطة والمهام', 'Activities & Tasks'), icon: 'checkbox-outline', screen: 'Activities', color: colors.blue, show: !effectiveClinicView },
    { key: 'meetings', label: tr('الاجتماعات', 'Meetings'), icon: 'calendar-outline', screen: 'Meetings', color: colors.brandDark, show: !effectiveClinicView },
    { key: 'followups', label: tr('المتابعات', 'Follow-ups'), icon: 'time-outline', screen: 'FollowUps', color: colors.rose, show: !effectiveClinicView },
    { key: 'team', label: tr('إدارة الفريق', 'Team Management'), icon: 'people-outline', screen: 'Team', color: colors.emerald, show: !effectiveClinicView && !isSales },
    { key: 'analytics', label: tr('التقارير والتحليلات', 'Analytics'), icon: 'bar-chart-outline', screen: 'Analytics', color: colors.brandDark, show: !effectiveClinicView && !isSales },
    { key: 'sociallens', label: tr('الربط مع SocialLens', 'SocialLens Webhook'), icon: 'git-network-outline', screen: 'SocialLens', color: colors.blue, show: !effectiveClinicView && !isSales },
    { key: 'chats', label: tr('المحادثات', 'Chats'), icon: 'chatbubbles-outline', screen: 'Chats', color: colors.emerald, show: effectiveClinicView },
    { key: 'clinicLeads', label: tr('عملاء العيادة', 'Clinic Leads'), icon: 'medkit-outline', screen: 'ClinicLeads', color: colors.purple, show: effectiveClinicView },
    { key: 'calendar', label: tr('تقويم الحجوزات', 'Booking Calendar'), icon: 'calendar-number-outline', screen: 'BookingCalendar', color: colors.blue, show: effectiveClinicView },
    { key: 'bookingSetup', label: tr('إعدادات الحجوزات', 'Booking Setup'), icon: 'options-outline', screen: 'BookingSetup', color: colors.brandDark, show: effectiveClinicView },
    { key: 'admin', label: tr('إعدادات المنصة', 'Admin Setup'), icon: 'settings-outline', screen: 'AdminSetup', color: colors.rose, show: !effectiveClinicView && isOwner },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={tr('القائمة والخدمات', 'All Screens & Settings')} />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 36 }}>
        {/* Account Card */}
        <Card>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                {(session?.user?.user_metadata?.full_name as string) || session?.user?.email}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: ar ? 'right' : 'left' }}>
                {session?.user?.email}
              </Text>
            </View>
            <Badge label={activeWorkspace?.my_role || (isClinicUser ? 'Clinic' : 'CRM')} tone="amber" />
          </View>

          {workspaces.length > 1 ? (
            <View style={{ marginTop: 12 }}>
              <SelectField
                label={tr('تبديل مساحة العمل', 'Switch Workspace')}
                value={activeWorkspace?.id || ''}
                onSelect={(id) => {
                  const found = workspaces.find((w) => w.id === id);
                  if (found) setActiveWorkspace(found);
                }}
                options={workspaces.map((w) => ({ value: w.id, label: w.name }))}
              />
            </View>
          ) : null}
        </Card>

        {/* All Screens Grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {items
            .filter((i) => i.show)
            .map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => navigation.navigate(item.screen)}
                activeOpacity={0.8}
                style={{
                  width: '48%',
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 14,
                  gap: 8,
                  alignItems: ar ? 'flex-end' : 'flex-start',
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: colors.surfaceAlt,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800', textAlign: ar ? 'right' : 'left' }}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
        </View>

        <PrimaryButton
          label={tr('تسجيل الخروج', 'Sign Out')}
          onPress={() => {
            const msg = tr('هل تريد الخروج من الحساب؟', 'Sign out of your account?');
            if (Platform.OS === 'web') {
              if (typeof window !== 'undefined' && window.confirm(msg)) {
                void signOut();
              }
              return;
            }
            Alert.alert(tr('تسجيل الخروج', 'Sign Out'), msg, [
              { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
              { text: tr('خروج', 'Sign Out'), style: 'destructive', onPress: () => void signOut() },
            ]);
          }}
          tone="rose"
          icon="log-out-outline"
        />
      </ScrollView>
    </View>
  );
}
