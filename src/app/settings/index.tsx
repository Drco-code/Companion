import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { initialsOf } from '@/components/controls';
import { Icon } from '@/components/icon';
import { INSET, Row, Section } from '@/components/list';
import { syncedLabel } from '@/lib/time';
import { useSakai } from '@/providers/sakai-provider';
import { useSettings } from '@/providers/settings-provider';
import { cancelReminders } from '@/services/reminders';
import { useColors } from '@/theme/colors';
import { justified, paragraphProps, space, type } from '@/theme/type';

function NavRow({ icon, title, value, onPress, destructive }: { icon: { ios: string; android: string }; title: string; value?: string; onPress: () => void; destructive?: boolean }) {
  const c = useColors();
  const color = destructive ? c.red : c.text;
  return (
    <Row onPress={onPress} accessibilityLabel={value ? `${title}, ${value}` : title}>
      <View style={styles.row}>
        <Icon ios={icon.ios} android={icon.android} size={20} color={destructive ? c.red : c.textSecondary} />
        <Text style={[type.body, styles.flex, { color }]}>{title}</Text>
        {value ? <Text style={[type.body, { color: c.textSecondary }]}>{value}</Text> : null}
        {!destructive ? <Icon ios="chevron.right" android="chevron_right" size={14} color={c.textTertiary} /> : null}
      </View>
    </Row>
  );
}

export default function SettingsScreen() {
  const c = useColors();
  const { student, syncedAt, syncing, refresh, signOut } = useSakai();
  const { prefs, permission } = useSettings();
  const onCount = [prefs.remind24h, prefs.remind1h, prefs.remind3d].filter(Boolean).length;

  const confirmSignOut = () =>
    Alert.alert(
      'Sign out?',
      'This removes your Student ID and PIN, cached deadlines and announcements from this phone and cancels all reminders.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            await cancelReminders();
            await signOut();
          },
        },
      ],
    );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      <Section>
        <Row>
          <View style={styles.account}>
            <View style={[styles.avatar, { backgroundColor: c.primary }]}>
              <Text style={[type.cardTitle, { color: c.onPrimary }]}>{initialsOf(student?.name)}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={[type.cardTitle, { color: c.text }]} numberOfLines={1}>
                {student?.name ?? 'UG student'}
              </Text>
              <Text style={[type.meta, { color: c.textSecondary }]} numberOfLines={1}>
                {[student?.student_id && `Student ID ${student.student_id}`, student?.email].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>
        </Row>
      </Section>

      <Section>
        <NavRow
          icon={{ ios: 'bell', android: 'notifications' }}
          title="Notifications"
          value={permission === 'granted' ? `${onCount} on` : 'Off'}
          onPress={() => router.push('/settings/notifications')}
        />
      </Section>

      <Section title="Sync" footer="Sakai data is saved on this phone, so deadlines and announcements open offline.">
        <NavRow
          icon={{ ios: 'arrow.clockwise', android: 'sync' }}
          title={syncing ? 'Syncing…' : 'Sync now'}
          value={syncedLabel(syncedAt).replace('synced ', '')}
          onPress={() => void refresh(true)}
        />
      </Section>

      <Section title="Privacy" inset={INSET.icon}>
        <Row>
          <View style={styles.rowTop}>
            <Icon ios="lock.shield" android="lock" size={20} color={c.textSecondary} />
            <View style={styles.flex}>
              <Text style={[type.body, { color: c.text }]}>Your PIN</Text>
              <Text style={[type.meta, justified, { color: c.textSecondary }]} {...paragraphProps}>
                Stored in this phone’s secure storage (Keychain / Keystore). Only ever sent to sakai.ug.edu.gh.
              </Text>
            </View>
          </View>
        </Row>
        <Row>
          <View style={styles.rowTop}>
            <Icon ios="info.circle" android="info" size={20} color={c.textSecondary} />
            <View style={styles.flex}>
              <Text style={[type.body, { color: c.text }]}>About this app</Text>
              <Text style={[type.meta, { color: c.textSecondary }]}>Unofficial · not affiliated with the University of Ghana</Text>
            </View>
          </View>
        </Row>
      </Section>

      <Section footer="Removes your PIN, cached data and reminders from this phone.">
        <NavRow icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout' }} title="Sign out" destructive onPress={confirmSignOut} />
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 48, gap: space.section },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
