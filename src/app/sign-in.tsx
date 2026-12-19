import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner, Button } from '@/components/controls';
import { Icon } from '@/components/icon';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { justified, paragraphProps, radius, type } from '@/theme/type';

const isAndroid = Platform.OS === 'android';
const SAKAI_LOGIN = 'https://sakai.ug.edu.gh/portal';
// The transparent header floats over this screen: iOS nav bar 44, Material top app bar 64.
const HEADER_HEIGHT = isAndroid ? 64 : 44;

function Field({
  label,
  value,
  onChangeText,
  secure,
  error,
  inputRef,
  onSubmit,
  returnKeyType,
  textContentType,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secure?: boolean;
  error?: boolean;
  inputRef?: React.RefObject<TextInput | null>;
  onSubmit?: () => void;
  returnKeyType: 'next' | 'go';
  textContentType: 'username' | 'password';
  autoComplete: 'username' | 'current-password';
}) {
  const c = useColors();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const border = error ? c.red : focused ? c.text : c.outline;
  return (
    <View
      style={[
        styles.field,
        isAndroid
          ? { borderWidth: focused || error ? 2 : 1, borderColor: border, borderRadius: 4 }
          : { backgroundColor: 'transparent' },
      ]}
    >
      <Text style={[type.body, styles.label, { color: error ? c.red : c.text }]}>{label}</Text>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(v) => onChangeText(v.replace(/\D/g, ''))}
        keyboardType="number-pad"
        secureTextEntry={secure && hidden}
        textContentType={textContentType}
        autoComplete={autoComplete}
        autoCorrect={false}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={label}
        style={[type.body, styles.input, { color: c.text }]}
        placeholderTextColor={c.textTertiary}
        placeholder={secure ? '5 digits' : '8 digits'}
      />
      {secure ? (
        <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Show PIN' : 'Hide PIN'}>
          <Icon ios={hidden ? 'eye.slash' : 'eye'} android={hidden ? 'visibility_off' : 'visibility'} size={20} color={c.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default function SignInScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { connect, connecting, error, errorKind } = useSakai();
  const [studentId, setStudentId] = useState('');
  const [pin, setPin] = useState('');
  const pinRef = useRef<TextInput>(null);
  const rejected = errorKind === 'rejected';
  const canSubmit = studentId.length >= 6 && pin.length >= 4 && !connecting;

  const submit = async () => {
    if (!canSubmit) return;
    const ok = await connect(studentId, pin);
    if (!ok) setPin('');
  };

  return (
    <KeyboardAvoidingView style={[styles.screen, { backgroundColor: c.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* No automatic inset here: the top safe area is added by hand below, so it isn't counted twice. */}
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + HEADER_HEIGHT }]}
      >
        <Text style={[type.largeTitle, { color: c.text }]} accessibilityRole="header">
          Sign in
        </Text>
        <Text style={[type.body, { color: c.textSecondary }]}>Use the same Student ID and PIN as the Sakai website.</Text>

        <View style={[styles.group, !isAndroid && { backgroundColor: c.card }]}>
          <Field
            label="Student ID"
            value={studentId}
            onChangeText={setStudentId}
            textContentType="username"
            autoComplete="username"
            returnKeyType="next"
            onSubmit={() => pinRef.current?.focus()}
          />
          {!isAndroid ? <View style={[styles.separator, { backgroundColor: c.separator }]} /> : null}
          <Field
            label="PIN"
            value={pin}
            onChangeText={setPin}
            secure
            error={rejected}
            inputRef={pinRef}
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmit={() => void submit()}
          />
        </View>

        {rejected ? (
          <View style={styles.inlineError}>
            <Icon ios="exclamationmark.circle" android="error" size={16} color={c.red} />
            <Text style={[type.meta, styles.flex, { color: c.red }]} accessibilityLiveRegion="polite">
              {error}
            </Text>
          </View>
        ) : error ? (
          <Banner
            tone="warning"
            icon={{ ios: 'wifi.exclamationmark', android: 'wifi_off' }}
            title={errorKind === 'unreachable' ? 'Can’t reach Sakai' : 'Sakai didn’t answer'}
            body={error}
          />
        ) : (
          <View style={styles.privacy}>
            <Icon ios="lock.shield" android="lock" size={18} color={c.textSecondary} />
            <Text style={[type.meta, justified, styles.flex, { color: c.textSecondary }]} {...paragraphProps}>
              Your PIN stays on this phone, in its secure storage, and is only ever sent to sakai.ug.edu.gh.
            </Text>
          </View>
        )}

        <View style={styles.actions}>
          <Button label="Sign in" loading={connecting} disabled={!canSubmit} onPress={() => void submit()} />
          <Button
            label="Forgot your PIN?"
            variant="plain"
            onPress={() => void WebBrowser.openBrowserAsync(SAKAI_LOGIN)}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16, paddingBottom: 40 },
  group: { borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden', gap: isAndroid ? 16 : 0, marginTop: 8 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: isAndroid ? 56 : 52, paddingHorizontal: 16 },
  label: { width: isAndroid ? 92 : 96 },
  input: { flex: 1, paddingVertical: 12 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  inlineError: { flexDirection: 'row', gap: 8 },
  privacy: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  actions: { gap: 4, paddingTop: 8 },
});
