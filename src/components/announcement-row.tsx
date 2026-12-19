import * as Haptics from 'expo-haptics';
import { Link, router } from 'expo-router';
import type { SFSymbol } from 'sf-symbols-typescript';
import { Platform, Pressable, StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native';

import { Icon } from '@/components/icon';
import { Row, rowStyle, StatusDot } from '@/components/list';
import { SwipeRow } from '@/components/swipe-row';
import type { Announcement } from '@/data/sakai';
import { useAnnouncementActions } from '@/hooks/use-announcement-actions';
import { previewText } from '@/lib/html';
import { postedLabel } from '@/lib/time';
import { useColors } from '@/theme/colors';
import { type } from '@/theme/type';

const isIOS = Platform.OS === 'ios';
const isAndroid = Platform.OS === 'android';

type Props = {
  item: Announcement;
  unread: boolean;
  now: Date;
  /** Turn on swipe actions and the long-press menu (Inbox). */
  interactive?: boolean;
  /** Android: long-press opens the action sheet owned by the screen. */
  onOpenMenu?: (item: Announcement) => void;
};

function open(id: string) {
  router.push({ pathname: '/announcement/[id]', params: { id } });
}

function Content({ item, unread, now, pinned }: { item: Announcement; unread: boolean; now: Date; pinned?: boolean }) {
  const c = useColors();
  const when = postedLabel(item.postedAt, item.time, now);
  return (
    <View style={styles.row}>
      <View style={styles.dot}>{unread ? <StatusDot color={c.text} /> : <View style={styles.dotSpace} />}</View>
      <View style={styles.text}>
        <View style={styles.top}>
          <Text style={[type.metaStrong, styles.flex, { color: c.textSecondary }]} numberOfLines={1}>
            {item.courseCode}
          </Text>
          {pinned ? <Icon ios="pin.fill" android="keep" size={13} color={c.textSecondary} /> : null}
          <Text style={[type.meta, { color: unread ? c.text : c.textSecondary }]}>{when}</Text>
        </View>
        <Text style={[unread ? type.headline : type.body, { color: c.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[type.meta, { color: c.textSecondary }]} numberOfLines={2}>
          {previewText(item.preview)}
        </Text>
      </View>
    </View>
  );
}

export function AnnouncementRow({ item, unread, now, interactive, onOpenMenu }: Props) {
  if (interactive) return <InteractiveRow item={item} now={now} onOpenMenu={onOpenMenu} />;
  const when = postedLabel(item.postedAt, item.time, now);
  return (
    <Row onPress={() => open(item.id)} accessibilityLabel={`${unread ? 'Unread. ' : ''}${item.courseCode}, ${item.title}, ${when}`}>
      <Content item={item} unread={unread} now={now} />
    </Row>
  );
}

/**
 * Inbox row. iOS: swipe right = read/unread, swipe left = Pin and Hide (long swipe
 * hides), long-press = native context menu. Android: swipe right = read/unread,
 * long-press = action sheet. Screen readers get all three as custom actions.
 */
function InteractiveRow({ item, now, onOpenMenu }: { item: Announcement; now: Date; onOpenMenu?: (item: Announcement) => void }) {
  const c = useColors();
  const actions = useAnnouncementActions(item.id);
  const { unread, pinned, read, pin, hide } = actions;
  const when = postedLabel(item.postedAt, item.time, now);
  const label = `${unread ? 'Unread. ' : ''}${pinned ? 'Pinned. ' : ''}${item.courseCode}, ${item.title}, ${when}`;

  const a11yActions = actions.all.map((action) => ({ name: action.key, label: action.label }));
  const onA11yAction = (event: AccessibilityActionEvent) => {
    actions.all.find((action) => action.key === event.nativeEvent.actionName)?.run();
  };

  const leading = {
    label: unread ? 'Read' : 'Unread',
    icon: read.icon,
    color: c.primary,
    tint: c.onPrimary,
    onPress: read.run,
  };
  const trailing = isIOS
    ? [
        { label: pin.label, icon: pin.icon, color: c.fill, tint: c.text, onPress: pin.run },
        { label: hide.label === 'Hide' ? 'Hide' : 'Show', icon: hide.icon, color: c.primary, tint: c.onPrimary, onPress: hide.run },
      ]
    : undefined;

  const content = <Content item={item} unread={unread} now={now} pinned={pinned} />;

  return (
    <SwipeRow leading={leading} trailing={trailing} background={c.card}>
      {isIOS ? (
        // Native UIKit context menu on long-press (no preview: opening the post would mark it read).
        <Link href={{ pathname: '/announcement/[id]', params: { id: item.id } }} asChild>
          <Link.Trigger>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityActions={a11yActions}
              onAccessibilityAction={onA11yAction}
              style={({ pressed }) => [rowStyle, pressed && { backgroundColor: c.fill }]}
            >
              {content}
            </Pressable>
          </Link.Trigger>
          <Link.Menu>
            {actions.all.map((action) => (
              <Link.MenuAction key={action.key} icon={action.icon.ios as SFSymbol} onPress={action.run}>
                {action.label}
              </Link.MenuAction>
            ))}
          </Link.Menu>
        </Link>
      ) : (
        <Row
          onPress={() => open(item.id)}
          onLongPress={
            onOpenMenu
              ? () => {
                  if (isAndroid) void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press);
                  onOpenMenu(item);
                }
              : undefined
          }
          accessibilityLabel={label}
          accessibilityActions={a11yActions}
          onAccessibilityAction={onA11yAction}
        >
          {content}
        </Row>
      )}
    </SwipeRow>
  );
}

const styles = StyleSheet.create({
  // Same 12 gap as deadline rows, so text lines up across lists (INSET.dot).
  row: { flexDirection: 'row', gap: 12 },
  // Centred on the first line (the course code).
  dot: { height: type.metaStrong.lineHeight ?? 18, width: 8, justifyContent: 'center' },
  dotSpace: { width: 8 },
  text: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
});
