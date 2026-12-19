import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/controls';
import { Icon } from '@/components/icon';
import { INSET, Row, Section } from '@/components/list';
import { useSettings } from '@/providers/settings-provider';
import { remindersSupported } from '@/services/reminders';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

/** Explain reminders before the system permission prompt. Plain facts, no pre-ticked toggles. */
export default function AllowRemindersScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { askPermission, update } = useSettings();
  const [busy, setBusy] = useState(false);

  const finish = async (ask: boolean) => {
    setBusy(true);
    try {
      if (ask && remindersSupported) await askPermission();
    } catch {
      // Permission can be granted later from Settings.
    } finally {
      await update({ onboarded: true });
      setBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: c.background, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 48 }]}>
        <View style={styles.hero}>
          <View style={[styles.mark, { backgroundColor: c.fill }]}>
            <Icon ios="bell" android="notifications_active" size={40} color={c.text} />
          </View>
          <Text style={[type.title, styles.center, { color: c.text }]}>Get reminded before it’s due</Text>
          <Text style={[type.body, styles.center, { color: c.textSecondary }]}>
            Reminders are scheduled on this phone after every sync, so they arrive even without data.
          </Text>
        </View>
        <Section inset={INSET.icon}>
          <Row>
            <View style={styles.row}>
              <Icon ios="clock" android="schedule" size={20} color={c.textSecondary} />
              <Text style={[type.body, { color: c.text }]}>24 hours before</Text>
            </View>
          </Row>
          <Row>
            <View style={styles.row}>
              <Icon ios="bell" android="notifications" size={20} color={c.textSecondary} />
              <View style={styles.flex}>
                <Text style={[type.body, { color: c.text }]}>1 hour before</Text>
                {Platform.OS === 'ios' ? (
                  <Text style={[type.meta, { color: c.textSecondary }]}>Shows even when Focus is on</Text>
                ) : null}
              </View>
            </View>
          </Row>
        </Section>
        <Text style={[type.meta, styles.note, { color: c.textSecondary }]}>
          {remindersSupported
            ? 'You can change these any time in Settings.'
            : 'Reminders need the full app build — Expo Go on Android can’t schedule them. Everything else works.'}
        </Text>
      </ScrollView>
      <View style={styles.actions}>
        {remindersSupported ? (
          <>
            <Button label="Allow notifications" loading={busy} onPress={() => void finish(true)} />
            <Button label="Not now" variant="plain" disabled={busy} onPress={() => void finish(false)} />
          </>
        ) : (
          <Button label="Continue" loading={busy} onPress={() => void finish(false)} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 24, paddingBottom: 24 },
  hero: { alignItems: 'center', gap: 12, paddingHorizontal: space.page },
  mark: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  note: { paddingHorizontal: space.page, textAlign: 'center' },
  actions: { paddingHorizontal: space.page, paddingTop: 12, gap: 4 },
});
