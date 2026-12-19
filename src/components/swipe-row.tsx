import * as Haptics from 'expo-haptics';
import { useRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icon';
import { useColors } from '@/theme/colors';
import { radius, type } from '@/theme/type';

export type SwipeAction = {
  label: string;
  icon: { ios: string; android: string };
  /** Background of the revealed button. */
  color: string;
  /** Icon and label colour on that background. */
  tint: string;
  onPress: () => void;
};

type Props = {
  children: ReactNode;
  /** Revealed by swiping right; runs as soon as the swipe passes the threshold. */
  leading?: SwipeAction;
  /** Revealed by swiping left; tap one. A long swipe runs the last one (iOS Mail style). */
  trailing?: SwipeAction[];
  /** Background behind the row content, so the actions stay hidden until swiped. */
  background: string;
};

const LEADING_WIDTH = 88;
const ACTION_WIDTH = 76;
/** How far past the open position (as a multiple of the panel width) a long swipe arms the last action. */
const FULL_SWIPE = 1.6;

function feedback() {
  if (Platform.OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  else if (Platform.OS === 'android') void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Gesture_End);
}

function ActionButton({ action, width, onPress }: { action: SwipeAction; width: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={action.label}
      style={[styles.action, { width, backgroundColor: action.color }]}
    >
      <Icon ios={action.icon.ios} android={action.icon.android} size={20} color={action.tint} />
      <Text style={[type.caption, styles.actionLabel, { color: action.tint }]} numberOfLines={1}>
        {action.label}
      </Text>
    </Pressable>
  );
}

function TrailingPanel({
  actions,
  progress,
  onArm,
  run,
}: {
  actions: SwipeAction[];
  progress: SharedValue<number>;
  onArm: (armed: boolean) => void;
  run: (action: SwipeAction) => void;
}) {
  // Watch the overshoot on the UI thread; tell JS when a long swipe arms or disarms.
  useAnimatedReaction(
    () => progress.value >= FULL_SWIPE,
    (armed, previous) => {
      if (previous !== null && armed !== previous) scheduleOnRN(onArm, armed);
    },
  );
  return (
    <View style={styles.panel}>
      {actions.map((action) => (
        <ActionButton key={action.label} action={action} width={ACTION_WIDTH} onPress={() => run(action)} />
      ))}
    </View>
  );
}

/**
 * A list row with swipe actions, on native gestures (react-native-gesture-handler).
 * Long-press menus are separate (native context menu / sheet), so every action
 * stays reachable without swiping and for screen readers.
 */
export function SwipeRow({ children, leading, trailing, background }: Props) {
  const c = useColors();
  const ref = useRef<SwipeableMethods>(null);
  const armed = useRef(false);
  const hasTrailing = !!trailing && trailing.length > 0;

  const run = (action: SwipeAction) => {
    ref.current?.close();
    action.onPress();
  };

  const onArm = (next: boolean) => {
    armed.current = next;
    if (next) feedback();
  };

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={1.5}
      overshootFriction={hasTrailing ? 1 : 8}
      leftThreshold={LEADING_WIDTH * 0.7}
      rightThreshold={ACTION_WIDTH}
      overshootLeft={false}
      overshootRight={hasTrailing}
      // Android rows are separate 4dp-rounded tiles; clip the actions to the same shape.
      containerStyle={{ backgroundColor: c.background, borderRadius: radius.row, overflow: 'hidden' }}
      childrenContainerStyle={{ backgroundColor: background, borderRadius: radius.row }}
      renderLeftActions={
        leading
          ? () => (
              <View style={styles.panel}>
                <ActionButton action={leading} width={LEADING_WIDTH} onPress={() => run(leading)} />
              </View>
            )
          : undefined
      }
      renderRightActions={
        hasTrailing
          ? (progress) => <TrailingPanel actions={trailing} progress={progress} onArm={onArm} run={run} />
          : undefined
      }
      onSwipeableWillOpen={(direction) => {
        // RIGHT = the row moved right, revealing the leading action: run it straight away.
        if (direction === SwipeDirection.RIGHT && leading) {
          feedback();
          run(leading);
        } else if (direction === SwipeDirection.LEFT && hasTrailing && armed.current) {
          armed.current = false;
          run(trailing[trailing.length - 1]);
        }
      }}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row' },
  action: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 6 },
  actionLabel: { fontWeight: '600' },
});
