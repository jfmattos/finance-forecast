import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';

/** The Manrope faces the app uses, for useFonts in the root layout */
export const FONT_FILES = {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
};

/**
 * Each weight of a custom font is its own family: on iOS and Android `fontWeight` can't pick a
 * face of a custom family, and asking for one makes the system fake a bold.
 */
const FAMILY_BY_WEIGHT: Record<string, keyof typeof FONT_FILES> = {
  '100': 'Manrope_400Regular',
  '200': 'Manrope_400Regular',
  '300': 'Manrope_400Regular',
  '400': 'Manrope_400Regular',
  normal: 'Manrope_400Regular',
  '500': 'Manrope_500Medium',
  '600': 'Manrope_600SemiBold',
  '700': 'Manrope_700Bold',
  bold: 'Manrope_700Bold',
  '800': 'Manrope_800ExtraBold',
  '900': 'Manrope_800ExtraBold',
};

export function fontFamily(weight: TextStyle['fontWeight'] = '400') {
  return FAMILY_BY_WEIGHT[String(weight)] ?? 'Manrope_400Regular';
}

/** A text style with its `fontWeight` turned into the matching Manrope family */
export function withFont(style: StyleProp<TextStyle>): TextStyle {
  const { fontWeight, ...rest } = StyleSheet.flatten(style) ?? {};
  return { ...rest, fontFamily: rest.fontFamily ?? fontFamily(fontWeight) };
}
