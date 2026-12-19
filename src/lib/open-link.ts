import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';

import { resolveSakaiUrl, withSakaiSession } from '@/services/sakai-direct';

/**
 * Opens a link from Sakai content: email and phone links go to the system app,
 * everything else opens in the in-app browser (Sakai files carry the session).
 */
export async function openLink(href: string): Promise<void> {
  const url = resolveSakaiUrl(href);
  try {
    if (/^(mailto|tel|sms):/i.test(url)) {
      await Linking.openURL(url);
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      throw new Error('unsupported');
    }
    await WebBrowser.openBrowserAsync(await withSakaiSession(url));
  } catch {
    Alert.alert('Couldn’t open this link', url);
  }
}
