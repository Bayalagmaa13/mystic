// ФАЙЛЫН ҮҮРЭГ: Имэйл дэх сэргээх линкээс нээгдэж, шинэ нууц үг хадгална (mystic://reset)
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/services/api';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { ErrorState, Header, SkeletonList } from '@/components/ui';

/** Линкийн # тэмдгийн араас Supabase-ийн өгсөн утгуудыг уншина: #access_token=...&refresh_token=... */
function readHash(url: string) {
  const pairs = (url.split('#')[1] ?? '').split('&').map((p) => p.split('='));
  return Object.fromEntries(pairs.map(([k, v]) => [k, decodeURIComponent(v ?? '')])) as Record<string, string>;
}

export default function Reset() {
  const url = Linking.useLinkingURL();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [saving, setSaving] = useState(false);

  // Линкийн token-оор түр нэвтэрнэ. Token буруу эсвэл хугацаа дууссан бол форм нээгдэхгүй
  useEffect(() => {
    if (!url) return;
    const h = readHash(url);
    if (h.type !== 'recovery' || !h.access_token || !h.refresh_token) {
      setError('Линкийн хугацаа дууссан эсвэл буруу байна. Дахин илгээнэ үү.');
      return;
    }
    setError(null);
    supabase.auth.setSession({ access_token: h.access_token, refresh_token: h.refresh_token }).then(({ error: e }) => {
      if (e) setError(friendlyError(e));
      else setReady(true);
    });
  }, [url]);

  async function submit() {
    // Бүртгүүлэхтэй ижил дүрэм: 8-аас доошгүй тэмдэгт, дор хаяж 1 тоо
    if (password.length < 8 || !/\d/.test(password)) return setError('Нууц үг 8-аас доошгүй тэмдэгттэй, 1 тоотой байна');
    if (password !== repeat) return setError('Нууц үг таарахгүй байна');
    setSaving(true);
    setError(null);
    const { error: e } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (e) return setError(friendlyError(e));
    Alert.alert('Амжилттай', 'Нууц үг шинэчлэгдлээ.');
    router.replace('/');
  }

  return (
    <Screen scroll>
      <Header onBack={() => router.replace('/')} />
      <Txt variant="h1">Шинэ нууц үг</Txt>
      {error ? <ErrorState message={error} /> : null}
      {ready ? (
        <>
          <Input label="Шинэ нууц үг" value={password} onChangeText={setPassword} placeholder="Хамгийн багадаа 8 тэмдэгт, 1 тоо" password autoCapitalize="none" />
          <Input label="Давтах" value={repeat} onChangeText={setRepeat} password autoCapitalize="none" />
          <Button title="Хадгалах" loading={saving} onPress={submit} />
        </>
      ) : error ? (
        <Button title="Линк дахин авах" kind="soft" onPress={() => router.replace('/forgot')} />
      ) : (
        <SkeletonList count={1} />
      )}
    </Screen>
  );
}
