import { Platform, useColorScheme } from 'react-native';

/**
 * Design tokens from the Figma file (variable collection "Sakai colour").
 * Monochrome + status colour only. iOS values follow UIKit semantic colours
 * (secondary label darkened to pass WCAG AA); Android uses a static
 * monochrome Material 3 scheme (dynamic colour intentionally off).
 */
export type Palette = {
  background: string;
  card: string;
  cardRaised: string;
  fill: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  separator: string;
  outline: string;
  primary: string;
  onPrimary: string;
  red: string;
  redFill: string;
  amber: string;
  amberFill: string;
  green: string;
  dotEmpty: string;
};

const ios = {
  light: {
    background: '#F3F3F1',
    card: '#FFFFFF',
    cardRaised: '#FFFFFF',
    fill: 'rgba(118,118,128,0.12)',
    text: '#000000',
    textSecondary: 'rgba(60,60,67,0.76)',
    textTertiary: 'rgba(60,60,67,0.3)',
    separator: 'rgba(60,60,67,0.29)',
    outline: 'rgba(60,60,67,0.18)',
    primary: '#141416',
    onPrimary: '#FFFFFF',
    red: '#D70015',
    redFill: 'rgba(255,59,48,0.12)',
    amber: '#C93400',
    amberFill: 'rgba(255,149,0,0.14)',
    green: '#1E7B34',
    dotEmpty: 'rgba(118,118,128,0.14)',
  },
  dark: {
    background: '#000000',
    card: '#1C1C1E',
    cardRaised: '#2C2C2E',
    fill: 'rgba(118,118,128,0.24)',
    text: '#FFFFFF',
    textSecondary: 'rgba(235,235,245,0.6)',
    textTertiary: 'rgba(235,235,245,0.3)',
    separator: 'rgba(84,84,88,0.6)',
    outline: 'rgba(84,84,88,0.6)',
    primary: '#F2F2F4',
    onPrimary: '#141416',
    red: '#FF6961',
    redFill: 'rgba(255,69,58,0.2)',
    amber: '#FFB340',
    amberFill: 'rgba(255,159,10,0.2)',
    green: '#30DB5B',
    dotEmpty: 'rgba(118,118,128,0.3)',
  },
} satisfies Record<'light' | 'dark', Palette>;

const android = {
  light: {
    background: '#F5F5F3',
    card: '#FFFFFF',
    cardRaised: '#E9E9E7',
    fill: '#E2E2E0',
    text: '#1B1B1D',
    textSecondary: '#4A4A4E',
    textTertiary: '#78787C',
    separator: '#D6D6D3',
    outline: '#D6D6D3',
    primary: '#1B1B1D',
    onPrimary: '#FFFFFF',
    red: '#BA1A1A',
    redFill: '#FFDAD6',
    amber: '#8B5000',
    amberFill: '#FFE4BA',
    green: '#1E7B34',
    dotEmpty: '#E2E2E0',
  },
  dark: {
    background: '#121213',
    card: '#1B1B1D',
    cardRaised: '#29292B',
    fill: '#333336',
    text: '#E6E6E8',
    textSecondary: '#C7C7CA',
    textTertiary: '#919195',
    separator: '#46464A',
    outline: '#46464A',
    primary: '#E6E6E8',
    onPrimary: '#1B1B1D',
    red: '#FFB4AB',
    redFill: '#93000A',
    amber: '#FFB95C',
    amberFill: '#5A3B00',
    green: '#7BD88F',
    dotEmpty: '#333336',
  },
} satisfies Record<'light' | 'dark', Palette>;

export function useColors(): Palette {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return Platform.OS === 'android' ? android[scheme] : ios[scheme];
}

export function useIsDark(): boolean {
  return useColorScheme() === 'dark';
}
