import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';

export function AppHeader({
  title,
  subtitle,
  onBack,
  rightAction,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}) {
  const { ar, colors, toggleLang, toggleTheme, theme, activeWorkspace, isOwner, isManager, isSales, isClinicUser, tr, canSwitchView, viewMode, toggleViewMode } =
    useApp();
  const insets = useSafeAreaInsets();

  const roleLabel = isClinicUser
    ? tr('العيادة', 'Clinic')
    : isOwner
    ? tr('المالك', 'Owner')
    : isManager
    ? tr('المدير', 'Manager')
    : isSales
    ? tr('مبيعات', 'Sales')
    : 'CRM';

  return (
    <View
      style={{
        paddingTop: Math.max(insets.top, 8) + 6,
        paddingBottom: 10,
        paddingHorizontal: 14,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          flexDirection: ar ? 'row-reverse' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.surfaceAlt,
              }}
            >
              <Ionicons name={ar ? 'arrow-forward' : 'arrow-back'} size={18} color={colors.ink} />
            </TouchableOpacity>
          ) : (
            <Image
              source={require('../../assets/tungsten-logo.png')}
              style={{ width: 34, height: 34, borderRadius: 17 }}
              resizeMode="contain"
            />
          )}

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={{
                color: colors.ink,
                fontSize: 15,
                fontWeight: '800',
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {title || 'Tungsten CRM APP'}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                color: colors.muted,
                fontSize: 11,
                fontWeight: '600',
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {subtitle || (activeWorkspace ? `${activeWorkspace.name} • ${roleLabel}` : roleLabel)}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {rightAction}
          {canSwitchView ? (
            <TouchableOpacity
              onPress={toggleViewMode}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 9,
                backgroundColor: viewMode === 'clinic' ? colors.brandDark : colors.purple,
              }}
            >
              <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '800' }}>
                {viewMode === 'clinic' ? tr('المبيعات', 'CRM') : tr('العيادة', 'Clinic')}
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={toggleLang}
            style={{
              paddingHorizontal: 9,
              paddingVertical: 6,
              borderRadius: 9,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surfaceAlt,
            }}
          >
            <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>{ar ? 'EN' : 'AR'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={toggleTheme}
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={theme === 'dark' ? 'sunny' : 'moon'} size={15} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
}) {
  const { colors } = useApp();
  const content = (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

export function Badge({
  label,
  tone = 'default',
}: {
  label: string;
  tone?: 'default' | 'amber' | 'emerald' | 'rose' | 'blue' | 'purple';
}) {
  const { colors } = useApp();
  const map = {
    default: { bg: colors.surfaceAlt, text: colors.ink, border: colors.border },
    amber: { bg: colors.amberBg, text: colors.brandDark, border: 'rgba(245,158,11,0.35)' },
    emerald: { bg: colors.emeraldBg, text: colors.emerald, border: 'rgba(16,185,129,0.35)' },
    rose: { bg: colors.roseBg, text: colors.rose, border: 'rgba(244,63,94,0.35)' },
    blue: { bg: colors.blueBg, text: colors.blue, border: 'rgba(59,130,246,0.35)' },
    purple: { bg: colors.purpleBg, text: colors.purple, border: 'rgba(139,92,246,0.35)' },
  }[tone];

  return (
    <View
      style={{
        backgroundColor: map.bg,
        borderColor: map.border,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 3,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: map.text, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'amber',
}: {
  label: string;
  value: string;
  hint?: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: 'amber' | 'emerald' | 'blue' | 'purple' | 'rose';
}) {
  const { ar, colors } = useApp();
  const iconColor =
    tone === 'emerald'
      ? colors.emerald
      : tone === 'blue'
      ? colors.blue
      : tone === 'purple'
      ? colors.purple
      : tone === 'rose'
      ? colors.rose
      : colors.brandDark;
  const iconBg =
    tone === 'emerald'
      ? colors.emeraldBg
      : tone === 'blue'
      ? colors.blueBg
      : tone === 'purple'
      ? colors.purpleBg
      : tone === 'rose'
      ? colors.roseBg
      : colors.amberBg;

  return (
    <Card style={{ flex: 1, minWidth: '46%', padding: 12 }}>
      <View
        style={{
          flexDirection: ar ? 'row-reverse' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '600', textAlign: ar ? 'right' : 'left' }}>
            {label}
          </Text>
          <Text
            style={{
              color: colors.ink,
              fontSize: 18,
              fontWeight: '900',
              marginTop: 4,
              textAlign: ar ? 'right' : 'left',
            }}
          >
            {value}
          </Text>
          {hint ? (
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 2, textAlign: ar ? 'right' : 'left' }}>
              {hint}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 11,
            backgroundColor: iconBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
      </View>
    </Card>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
}) {
  const { ar, colors } = useApp();
  return (
    <View
      style={{
        flexDirection: ar ? 'row-reverse' : 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 12,
        height: 42,
        gap: 8,
      }}
    >
      <Ionicons name="search" size={16} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={{
          flex: 1,
          color: colors.ink,
          fontSize: 13,
          textAlign: ar ? 'right' : 'left',
          paddingVertical: 4,
        }}
      />
      {value ? (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={16} color={colors.muted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function PillRow({
  items,
  selected,
  onSelect,
}: {
  items: Array<{ key: string; label: string }>;
  selected: string;
  onSelect: (key: string) => void;
}) {
  const { ar, colors } = useApp();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ maxWidth: '100%', flexGrow: 0, flexShrink: 1 }}
      contentContainerStyle={{
        flexDirection: ar ? 'row-reverse' : 'row',
        gap: 8,
        paddingVertical: 4,
      }}
    >
      {items.map((item) => {
        const active = item.key === selected;
        return (
          <TouchableOpacity
            key={item.key}
            onPress={() => onSelect(item.key)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: 12,
              backgroundColor: active ? colors.brandDark : colors.surface,
              borderWidth: 1,
              borderColor: active ? colors.brandDark : colors.border,
            }}
          >
            <Text
              style={{
                color: active ? '#FFFFFF' : colors.ink,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  loading,
  tone = 'brand',
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  tone?: 'brand' | 'emerald' | 'rose' | 'secondary';
  style?: any;
}) {
  const { colors } = useApp();
  const bg =
    tone === 'emerald'
      ? colors.emerald
      : tone === 'rose'
      ? colors.rose
      : tone === 'secondary'
      ? colors.surfaceAlt
      : colors.brandDark;
  const fg = tone === 'secondary' ? colors.ink : '#FFFFFF';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.8}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          backgroundColor: bg,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 11,
          borderWidth: tone === 'secondary' ? 1 : 0,
          borderColor: colors.border,
          opacity: loading ? 0.65 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : icon ? (
        <Ionicons name={icon} size={16} color={fg} />
      ) : null}
      <Text style={{ color: fg, fontSize: 13, fontWeight: '800' }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  secureTextEntry,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: any;
  multiline?: boolean;
  secureTextEntry?: boolean;
  editable?: boolean;
}) {
  const { ar, colors } = useApp();
  return (
    <View style={{ marginBottom: 12 }}>
      <Text
        style={{
          color: colors.muted,
          fontSize: 11,
          fontWeight: '700',
          marginBottom: 5,
          textAlign: ar ? 'right' : 'left',
        }}
      >
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        editable={editable}
        style={{
          backgroundColor: editable ? colors.surfaceAlt : colors.border,
          color: colors.ink,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 12,
          paddingVertical: Platform.OS === 'ios' ? 11 : 9,
          fontSize: 13,
          minHeight: multiline ? 76 : 42,
          textAlignVertical: multiline ? 'top' : 'center',
          textAlign: ar ? 'right' : 'left',
        }}
      />
    </View>
  );
}

export function SelectField({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onSelect: (val: string) => void;
}) {
  const { ar, colors } = useApp();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <View style={{ marginBottom: 12 }}>
      <Text
        style={{
          color: colors.muted,
          fontSize: 11,
          fontWeight: '700',
          marginBottom: 5,
          textAlign: ar ? 'right' : 'left',
        }}
      >
        {label}
      </Text>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={{
          flexDirection: ar ? 'row-reverse' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.surfaceAlt,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 12,
          height: 42,
        }}
      >
        <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700' }}>
          {current?.label || value || '—'}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.muted} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 18,
              maxHeight: '65%',
            }}
          >
            <Text
              style={{
                color: colors.ink,
                fontSize: 15,
                fontWeight: '800',
                marginBottom: 12,
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {label}
            </Text>
            <FlatList
              data={options}
              keyExtractor={(i) => i.value}
              renderItem={({ item }) => {
                const selected = item.value === value;
                return (
                  <TouchableOpacity
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                    style={{
                      flexDirection: ar ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 13,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      backgroundColor: selected ? colors.amberBg : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        color: selected ? colors.brandDark : colors.ink,
                        fontSize: 14,
                        fontWeight: selected ? '800' : '600',
                      }}
                    >
                      {item.label}
                    </Text>
                    {selected ? <Ionicons name="checkmark-circle" size={18} color={colors.brandDark} /> : null}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

export function ModalSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { ar, colors } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '90%',
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          <View
            style={{
              flexDirection: ar ? 'row-reverse' : 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 18,
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800' }}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ paddingHorizontal: 18, paddingTop: 14 }} keyboardShouldPersistTaps="handled">
            {children}
            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function LoadingView({ label }: { label?: string }) {
  const { colors, tr } = useApp();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 }}>
      <ActivityIndicator size="large" color={colors.brandDark} />
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
        {label || tr('جاري التحميل...', 'Loading...')}
      </Text>
    </View>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string }) {
  const { colors } = useApp();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 36, gap: 8 }}>
      <Ionicons name={icon} size={36} color={colors.muted} />
      <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      {subtitle ? (
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>{subtitle}</Text>
      ) : null}
    </View>
  );
}
