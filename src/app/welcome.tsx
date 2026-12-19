import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/controls';
import { Icon } from '@/components/icon';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

const PROMISES = [
  { icon: { ios: 'clock', android: 'schedule' }, title: 'Everything due, in one list', body: 'Assignments, tests and events from all your courses, soonest first.' },
  { icon: { ios: 'bell', android: 'notifications' }, title: 'Reminders that arrive on time', body: '24 hours and 1 hour before each deadline, scheduled on this phone.' },
  { icon: { ios: 'lock.shield', android: 'lock' }, title: 'Your PIN stays on this phone', body: 'The app signs in to sakai.ug.edu.gh directly. No other server ever sees it.' },
];

export default function WelcomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: c.background, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 56 }]}>
        <View style={[styles.mark, { backgroundColor: c.primary }]}>
          <Icon ios="graduationcap" android="school" size={52} color={c.onPrimary} />
        </View>
        <Text style={[type.title, styles.center, { color: c.text }]}>Sakai, made quick</Text>
        <Text style={[type.body, styles.center, { color: c.textSecondary }]}>
          What’s due across your UG courses, at a{'\u00A0'}glance.
        </Text>
        <View style={styles.list}>
          {PROMISES.map((p) => (
            <View key={p.title} style={styles.item}>
              <Icon ios={p.icon.ios} android={p.icon.android} size={26} color={c.text} />
              <View style={styles.itemText}>
                <Text style={[type.headline, { color: c.text }]}>{p.title}</Text>
                <Text style={[type.meta, { color: c.textSecondary }]}>{p.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <Button label="Continue" onPress={() => router.push('/sign-in')} />
        <Text style={[type.meta, styles.center, { color: c.textSecondary }]}>Not an official University of Ghana app.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // One side margin (space.page) for the text, the list and the button.
  content: { alignItems: 'center', paddingHorizontal: space.page, gap: 12, paddingBottom: 24 },
  mark: { width: 96, height: 96, borderRadius: 24, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  center: { textAlign: 'center' },
  list: { alignSelf: 'stretch', gap: 24, paddingTop: 32 },
  item: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  itemText: { flex: 1, gap: 2 },
  actions: { paddingHorizontal: space.page, paddingTop: 12, gap: 12 },
});
