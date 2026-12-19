import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { Card } from '@/components/list';
import { useColors } from '@/theme/colors';
import { justified, paragraphProps, type } from '@/theme/type';

const isAndroid = Platform.OS === 'android';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'plain';
  icon?: { ios: string; android: string };
  loading?: boolean;
  disabled?: boolean;
  size?: 'large' | 'small';
  style?: ViewStyle;
};

/**
 * Capsule button. Primary = iOS .borderedProminent (monochrome tint) / M3 filled;
 * secondary = iOS .bordered / M3 outlined; plain = text button.
 */
export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, size = 'large', style }: ButtonProps) {
  const c = useColors();
  const height = size === 'large' ? (isAndroid ? 56 : 52) : 40;
  const fg = variant === 'primary' ? c.onPrimary : c.text;
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS === 'ios') void Haptics.selectionAsync();
        onPress();
      }}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      android_ripple={{ color: c.fill, borderless: false }}
      style={({ pressed }) => [
        styles.button,
        { height, borderRadius: height / 2 },
        variant === 'primary' && { backgroundColor: c.primary },
        variant === 'secondary' && (isAndroid ? { borderWidth: 1, borderColor: c.outline } : { backgroundColor: c.fill }),
        (pressed && !isAndroid) && { opacity: 0.7 },
        (disabled || loading) && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : null}
      {!loading && icon ? <Icon ios={icon.ios} android={icon.android} size={size === 'large' ? 18 : 16} color={fg} /> : null}
      <Text style={[size === 'large' ? type.headline : type.label, { color: variant === 'plain' ? c.text : fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

type BannerProps = {
  icon: { ios: string; android: string };
  title: string;
  body: string;
  tone?: 'neutral' | 'warning' | 'error';
  action?: { label: string; onPress: () => void };
};

/** Inline status banner: offline, sign-in needed, partial sync, errors. */
export function Banner({ icon, title, body, tone = 'neutral', action }: BannerProps) {
  const c = useColors();
  const accent = tone === 'warning' ? c.amber : tone === 'error' ? c.red : c.textSecondary;
  return (
    <Card style={styles.banner}>
      <View style={styles.bannerRow}>
        <Icon ios={icon.ios} android={icon.android} size={20} color={accent} />
        <View style={styles.bannerText}>
          <Text style={[type.headline, { color: c.text }]}>{title}</Text>
          <Text style={[type.meta, justified, { color: c.textSecondary }]} {...paragraphProps}>
            {body}
          </Text>
        </View>
      </View>
      {action ? (
        <Pressable onPress={action.onPress} accessibilityRole="button" style={styles.bannerAction} hitSlop={8}>
          <Text style={[type.label, { color: c.text }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

type EmptyProps = {
  icon: { ios: string; android: string };
  title: string;
  body: string;
  iconColor?: string;
  children?: ReactNode;
};

export function EmptyState({ icon, title, body, iconColor, children }: EmptyProps) {
  const c = useColors();
  return (
    <View style={styles.empty}>
      <Icon ios={icon.ios} android={icon.android} size={52} color={iconColor ?? c.textSecondary} />
      <Text style={[type.detailTitle, styles.center, { color: c.text }]}>{title}</Text>
      <Text style={[type.body, styles.center, { color: c.textSecondary }]}>{body}</Text>
      {children ? <View style={styles.emptyActions}>{children}</View> : null}
    </View>
  );
}

/** Header account button → Settings sheet. */
export function initialsOf(name: string | undefined | null): string {
  if (!name) return 'UG';
  return name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export function AccountButton({ name }: { name?: string | null }) {
  const c = useColors();
  const initials = initialsOf(name);
  return (
    <Pressable
      onPress={() => router.push('/settings' as Href)}
      accessibilityRole="button"
      accessibilityLabel="Account and settings"
      hitSlop={8}
      style={styles.account}
    >
      {isAndroid ? (
        <View style={[styles.avatar, { backgroundColor: c.primary }]}>
          <Text style={[type.metaStrong, { color: c.onPrimary }]}>{initials}</Text>
        </View>
      ) : (
        <Icon ios="person.crop.circle" android="account_circle" size={22} color={c.text} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20, overflow: 'hidden' },
  banner: { gap: 10 },
  bannerRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  bannerText: { flex: 1, gap: 2 },
  bannerAction: { alignSelf: 'flex-start', marginLeft: 32, minHeight: 32, justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 12, paddingHorizontal: 32, paddingVertical: 48 },
  emptyActions: { alignSelf: 'stretch', gap: 8, paddingTop: 12 },
  center: { textAlign: 'center' },
  account: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
