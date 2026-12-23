import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { AppProvider, useApp } from './src/context/AppContext';
import { LoadingView } from './src/components/UI';
import LoginScreen from './src/screens/LoginScreen';
import CrmDashboardScreen from './src/screens/CrmDashboardScreen';
import CrmContactsScreen from './src/screens/CrmContactsScreen';
import CrmContactDetailScreen from './src/screens/CrmContactDetailScreen';
import CrmDealsScreen from './src/screens/CrmDealsScreen';
import CrmCompaniesScreen from './src/screens/CrmCompaniesScreen';
import {
  CrmActivitiesScreen,
  CrmAnalyticsScreen,
  CrmFollowUpsScreen,
  CrmMeetingsScreen,
  CrmSocialLensScreen,
  CrmTeamScreen,
} from './src/screens/CrmOperationsScreens';
import {
  AdminSetupScreen,
  BookingCalendarScreen,
  BookingSetupScreen,
  ChatsScreen,
  ClinicLeadsScreen,
  ClinicOverviewScreen,
} from './src/screens/ClinicAndBookingScreens';
import MoreMenuScreen from './src/screens/MoreMenuScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { colors, tr, isSales, effectiveClinicView } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brandDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size }) => {
          let name: keyof typeof Ionicons.glyphMap = 'grid-outline';
          if (route.name === 'Overview') name = 'grid-outline';
          else if (route.name === 'Pipeline') name = 'people-outline';
          else if (route.name === 'Deals') name = 'trophy-outline';
          else if (route.name === 'Chats') name = 'chatbubbles-outline';
          else if (route.name === 'ClinicOverview') name = 'medkit-outline';
          else if (route.name === 'ClinicLeads') name = 'people-outline';
          else if (route.name === 'BookingCalendar') name = 'calendar-outline';
          else if (route.name === 'More') name = 'apps-outline';
          return <Ionicons name={name} size={size} color={color} />;
        },
      })}
    >
      {effectiveClinicView ? (
        <>
          <Tab.Screen name="ClinicOverview" component={ClinicOverviewScreen} options={{ title: tr('الرئيسية', 'Overview') }} />
          <Tab.Screen name="ClinicLeads" component={ClinicLeadsScreen} options={{ title: tr('العملاء', 'Leads') }} />
          <Tab.Screen name="BookingCalendar" component={BookingCalendarScreen} options={{ title: tr('التقويم', 'Calendar') }} />
          <Tab.Screen name="Chats" component={ChatsScreen} options={{ title: tr('المحادثات', 'Chats') }} />
          <Tab.Screen name="More" component={MoreMenuScreen} options={{ title: tr('المزيد', 'More') }} />
        </>
      ) : (
        <>
          {!isSales ? (
            <Tab.Screen name="Overview" component={CrmDashboardScreen} options={{ title: tr('الرئيسية', 'Overview') }} />
          ) : null}
          <Tab.Screen name="Pipeline" component={CrmContactsScreen} options={{ title: tr('الليدز', 'Pipeline') }} />
          <Tab.Screen name="Deals" component={CrmDealsScreen} options={{ title: tr('الصفقات', 'Won Deals') }} />
          <Tab.Screen name="More" component={MoreMenuScreen} options={{ title: tr('المزيد', 'More') }} />
        </>
      )}
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { ready, session, theme, colors } = useApp();

  if (!ready) {
    return (
      <ViewSafeFallback bg={colors.bg}>
        <LoadingView />
      </ViewSafeFallback>
    );
  }

  const navTheme = theme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!session ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="ContactDetail" component={CrmContactDetailScreen} />
            <Stack.Screen name="Companies" component={CrmCompaniesScreen} />
            <Stack.Screen name="Activities" component={CrmActivitiesScreen} />
            <Stack.Screen name="Meetings" component={CrmMeetingsScreen} />
            <Stack.Screen name="FollowUps" component={CrmFollowUpsScreen} />
            <Stack.Screen name="Team" component={CrmTeamScreen} />
            <Stack.Screen name="Analytics" component={CrmAnalyticsScreen} />
            <Stack.Screen name="SocialLens" component={CrmSocialLensScreen} />
            <Stack.Screen name="ClinicLeads" component={ClinicLeadsScreen} />
            <Stack.Screen name="Chats" component={ChatsScreen} />
            <Stack.Screen name="BookingCalendar" component={BookingCalendarScreen} />
            <Stack.Screen name="BookingSetup" component={BookingSetupScreen} />
            <Stack.Screen name="AdminSetup" component={AdminSetupScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function ViewSafeFallback({ bg, children }: { bg: string; children: React.ReactNode }) {
  return <SafeAreaProvider style={{ flex: 1, backgroundColor: bg }}>{children}</SafeAreaProvider>;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
