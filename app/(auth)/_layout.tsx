// ФАЙЛЫН ҮҮРЭГ: (auth) бүлгийн «хаалгач» — login, register, forgot дэлгэцүүдийг ороодог.
// (auth) хаалттай нэр URL-д ордоггүй: зам нь /login (/(auth)/login биш).
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/lib/theme';

export default function AuthLayout() {
  // session байвал хэрэглэгч нэвтэрсэн гэсэн үг
  const { session } = useAuth();
  // Нэвтэрсэн хэрэглэгч нэвтрэх дэлгэц рүү орох шаардлагагүй
  if (session) return <Redirect href="/" />;
  // Нэвтрээгүй бол доторх дэлгэцүүдийг Stack-аар харуулна. headerShown: false — өөрсдийн Header ашигладаг
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
