import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/controls';
import { Icon } from '@/components/icon';
import { Row, Section } from '@/components/list';
import { Toggle } from '@/components/toggle';
import { useSettings } from '@/providers/settings-provider';
import type { ReminderPrefs } from '@/services/reminders';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

function ToggleRow({ title, detail, value, onChange, disabled }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Row>
      <View style={[styles.row, disabled && { opacity: 0.45 }]}>
        <View style={styles.flex}>
          <Text style={[type.body, { color: c.text }]}>{title}</Text>
          {detail ? <Text style={[type.meta, { color: c.textSecondary }]}>{detail}</Text> : null}
        </View>
        <Toggle value={value} onChange={onChange} label={title} disabled={disabled} />
      </View>
    </Row>
  );
}

export default function NotificationSettings() {
  const c = useColors();
  const { prefs, update, permission, askPermission, scheduledCount } = useSettings();
  const allowed = permission === 'granted';
  const set = (key: keyof ReminderPrefs) => (value: boolean) => void update({ [key]: value });

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      {!allowed ? (
        <View style={styles.pad}>
          <Banner
            tone="warning"
            icon={{ ios: 'bell.slash', android: 'notifications_off' }}
            title={permission === 'unsupported' ? 'Reminders aren’t available here' : 'Notifications are off'}
            body={
              permission === 'unsupported'
                ? 'This build (Expo Go on Android) can’t schedule reminders. Install the full app build to get them.'
                : 'Reminders can’t appear until you allow notifications for this app.'
            }
            action={
              permission === 'unsupported'
                ? undefined
                : permission === 'undetermined'
                ? { label: 'Allow notifications', onPress: () => void askPermission() }
                : { label: 'Open system settings', onPress: () => void Linking.openSettings() }
            }
          />
        </View>
      ) : null}

      <Section
        title="Deadline reminders"
        footer={`Scheduled on this phone after each sync, so they arrive on time even with no data.${allowed ? ` ${scheduledCount} reminders are scheduled.` : ''}`}
      >
        <ToggleRow title="3 days before" value={prefs.remind3d} onChange={set('remind3d')} disabled={!allowed} />
        <ToggleRow title="24 hours before" value={prefs.remind24h} onChange={set('remind24h')} disabled={!allowed} />
        <ToggleRow
          title="1 hour before"
          detail={Platform.OS === 'ios' ? 'Time Sensitive — can show during Focus' : 'Uses the high-priority “Urgent” category'}
          value={prefs.remind1h}
          onChange={set('remind1h')}
          disabled={!allowed}
        />
      </Section>

      <Section footer="New-announcement alerts aren’t available yet. New posts show in Inbox, with a badge, each time the app syncs.">
        <Row onPress={() => void Linking.openSettings()}>
          <View style={styles.row}>
            <Icon ios="gearshape" android="tune" size={20} color={c.textSecondary} />
            <Text style={[type.body, styles.flex, { color: c.text }]}>
              {Platform.OS === 'android' ? 'Notification categories' : 'System notification settings'}
            </Text>
            <Icon ios="arrow.up.right" android="open_in_new" size={14} color={c.textTertiary} />
          </View>
        </Row>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 48, gap: space.section },
  pad: { paddingHorizontal: space.gutter },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
});
