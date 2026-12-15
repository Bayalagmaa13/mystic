// ФАЙЛЫН ҮҮРЭГ: Бүх апп ашиглах ГАНЦ Supabase клиентийг үүсгэнэ.
// Нэвтрэлтийн session-ийг утасны шифрлэгдсэн санд (SecureStore) хадгална.
// React Native-д дутуу URL классыг нөхнө — Supabase үүнгүйгээр ажиллахгүй
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { SUPABASE_ANON_KEY as anonKey, SUPABASE_URL as url } from './config';

/**
 * SecureStore нэг утганд ~2KB л хадгалдаг. Supabase-ийн session (JWT) үүнээс
 * урт байж болох тул утгыг 1800 тэмдэгтийн хэсгүүдэд хувааж хадгална.
 *   key_n  → хэдэн хэсэгтэй вэ
 *   key_0, key_1 ... → хэсгүүд
 */
const CHUNK = 1800;

// Supabase-д өгөх «storage» адаптер: getItem / setItem / removeItem гэсэн 3 функцтэй байх ёстой
const SecureChunkStorage = {
  // Хэсгүүдийг дарааллаар нь уншиж, нэг урт текст болгон нийлүүлнэ
  async getItem(key: string): Promise<string | null> {
    const count = await SecureStore.getItemAsync(`${key}_n`);
    if (!count) return null;
    let value = '';
    for (let i = 0; i < Number(count); i++) {
      value += (await SecureStore.getItemAsync(`${key}_${i}`)) ?? '';
    }
    return value;
  },
  // Хуучин утгыг устгаад, шинэ утгыг 1800 тэмдэгтээр хувааж хадгална
  async setItem(key: string, value: string): Promise<void> {
    await SecureChunkStorage.removeItem(key);
    const parts = Math.ceil(value.length / CHUNK);
    for (let i = 0; i < parts; i++) {
      await SecureStore.setItemAsync(`${key}_${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
    }
    await SecureStore.setItemAsync(`${key}_n`, String(parts));
  },
  // Бүх хэсэг болон тоолуурыг (key_n) устгана — гарах (signOut) үед дуудагдана
  async removeItem(key: string): Promise<void> {
    const count = await SecureStore.getItemAsync(`${key}_n`);
    if (!count) return;
    for (let i = 0; i < Number(count); i++) {
      await SecureStore.deleteItemAsync(`${key}_${i}`);
    }
    await SecureStore.deleteItemAsync(`${key}_n`);
  },
};

// createClient — сервертэй харилцах объект. Бусад файл `import { supabase } from '@/lib/supabase'` гэж ашиглана
export const supabase = createClient(url, anonKey, {
  auth: {
    // session-ийг дээрх шифрлэгдсэн адаптерт хадгална
    storage: SecureChunkStorage,
    // token-ий хугацаа дуусахаас өмнө автоматаар шинэчилнэ
    autoRefreshToken: true,
    // апп хаагаад нээхэд дахин нэвтрэх шаардлагагүй
    persistSession: true,
    // вэб биш тул URL-аас session хайхгүй
    detectSessionInUrl: false,
  },
});

// Апп идэвхтэй үед л token-оо автоматаар шинэчилнэ (батарей хэмнэнэ)
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
