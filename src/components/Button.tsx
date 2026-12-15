// ФАЙЛЫН ҮҮРЭГ: Аппын бүх товч. Нэг компонентоор 4 өөр хэв маяг гаргана.
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fonts, gradients, radius } from '@/lib/theme';
import { Txt } from './Txt';

// primary — алтан градиент, ghost — зөвхөн хүрээ, danger — улаан, soft — бүдэг нил
type Kind = 'primary' | 'ghost' | 'danger' | 'soft';

// Товчны авах параметрүүд (? тэмдэгтэй нь заавал биш)
interface Props {
  title: string;
  onPress?: () => void;
  kind?: Kind;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  size?: 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, kind = 'primary', loading, disabled, icon, size = 'md', style }: Props) {
  // Жижиг товч 40px, энгийн товч 52px өндөр
  const h = size === 'sm' ? 40 : 52;
  const textColor = kind === 'primary' ? colors.onGold : kind === 'danger' ? colors.danger : colors.text;
  // Ачаалж байх эсвэл идэвхгүй үед дарах боломжгүй, бүдэг харагдана
  const inactive = disabled || loading;

  // Товчны дотор тал: loading үед эргэлддэг дүрс, үгүй бол икон + текст
  const content = (
    <View style={[styles.inner, { height: h }]}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={textColor} />}
          <Txt style={{ color: textColor, fontFamily: kind === 'primary' ? fonts.bold : fonts.semibold, fontSize: size === 'sm' ? 14 : 16 }}>
            {title}
          </Txt>
        </>
      )}
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      disabled={inactive}
      onPress={() => {
        Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        { borderRadius: size === 'sm' ? radius.sm : radius.md, opacity: inactive ? 0.5 : pressed ? 0.85 : 1 },
        kind === 'ghost' && styles.ghost,
        kind === 'danger' && styles.danger,
        kind === 'soft' && styles.soft,
        style,
      ]}
    >
      {kind === 'primary' ? (
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      ) : null}
      {content}
    </Pressable>
  );
}

// Товчны төрөл бүрийн хүрээ, дэвсгэрийн загвар
const styles = StyleSheet.create({
  base: { overflow: 'hidden', alignSelf: 'stretch' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  ghost: { borderWidth: 1, borderColor: '#3A3163' },
  danger: { borderWidth: 1, borderColor: '#5A2433' },
  soft: { backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.borderHi },
});
