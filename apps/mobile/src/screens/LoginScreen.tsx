import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Card, InputField, PrimaryButton } from '../components/UI';

export default function LoginScreen() {
  const { ar, colors, tr, signIn, toggleLang, toggleTheme, theme } = useApp();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError(tr('يرجى إدخال البريد الإلكتروني وكلمة المرور', 'Please enter email and password'));
      return;
    }
    setBusy(true);
    setError(null);
    const err = await signIn(email.trim(), password);
    if (err) setError(err);
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: Math.max(insets.top, 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20),
          paddingHorizontal: 20,
          justifyContent: 'space-between',
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Bar */}
        <View
          style={{
            flexDirection: ar ? 'row-reverse' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Image
              source={require('../../assets/tungsten-logo.png')}
              style={{ width: 42, height: 42, borderRadius: 21 }}
              resizeMode="contain"
            />
            <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900' }}>
              Tungsten <Text style={{ color: colors.muted }}>CRM APP</Text>
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              onPress={toggleLang}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 10,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>
                {ar ? 'English' : 'العربية'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={toggleTheme}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={theme === 'dark' ? 'sunny' : 'moon'} size={17} color={colors.ink} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero & Form */}
        <View style={{ marginVertical: 24, gap: 18 }}>
          <View style={{ alignItems: ar ? 'flex-end' : 'flex-start' }}>
            <View
              style={{
                backgroundColor: colors.amberBg,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                marginBottom: 8,
              }}
            >
              <Text style={{ color: colors.brandDark, fontSize: 11, fontWeight: '800' }}>
                {tr('منصة إدارة المبيعات والعيادات', 'Sales & Clinic CRM Platform')}
              </Text>
            </View>
            <Text
              style={{
                color: colors.ink,
                fontSize: 28,
                fontWeight: '900',
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {tr('أهلاً بيك من جديد.', 'Welcome back.')}
            </Text>
            <Text
              style={{
                color: colors.muted,
                fontSize: 14,
                marginTop: 4,
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {tr('تابع شغلك وعملائك من موبايلك لحظة بلحظة.', 'Manage leads, deals, and clinics on the go.')}
            </Text>
          </View>

          <Card style={{ padding: 18 }}>
            <InputField
              label={tr('البريد الإلكتروني', 'Email')}
              value={email}
              onChangeText={setEmail}
              placeholder="admin@tungsten.com"
              keyboardType="email-address"
            />
            <InputField
              label={tr('كلمة المرور', 'Password')}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
            />

            {error ? (
              <View
                style={{
                  backgroundColor: colors.roseBg,
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 12,
                }}
              >
                <Text style={{ color: colors.rose, fontSize: 12, fontWeight: '700', textAlign: ar ? 'right' : 'left' }}>
                  {error}
                </Text>
              </View>
            ) : null}

            <PrimaryButton
              label={tr('تسجيل الدخول', 'Sign In')}
              onPress={handleLogin}
              loading={busy}
              icon="log-in-outline"
            />
          </Card>
        </View>

        <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center' }}>
          Tungsten CRM APP • Android & iOS
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
