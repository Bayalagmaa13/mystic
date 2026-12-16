// ФАЙЛЫН ҮҮРЭГ: Олон дэлгэцэд давтагддаг логикийг custom hook болгон нэг дор бичсэн.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { friendlyError, getTopics } from '@/services/api';
import type { Order, Topic } from '@/lib/types';

/** Нэвтрээгүй бол нэвтрэх дэлгэц рүү шилжүүлнэ (хамгаалалттай дэлгэц) */
export function useRequireAuth() {
  const { session, loading } = useAuth();
  useEffect(() => {
    if (!loading && !session) router.replace('/login');
  }, [loading, session]);
  return session;
}

/** Зөвхөн админд нээх дэлгэц. Жинхэнэ хамгаалалт нь RLS, энэ нь зөвхөн навигацийг хаана. */
export function useRequireAdmin() {
  const { session, profile, loading } = useAuth();
  const isAdmin = profile?.role === 'admin';
  useEffect(() => {
    if (loading) return;
    if (!session) router.replace('/login');
    else if (profile && !isAdmin) router.replace('/');
  }, [loading, session, profile, isAdmin]);
  return isAdmin;
}

/** Сэдвүүдийг нэг удаа татаж, апп даяар дахин ашиглана */
// Модулийн түвшний хувьсагч — бүх дэлгэц хуваалцах энгийн cache
let topicsCache: Topic[] | null = null;
export function useTopics() {
  const [topics, setTopics] = useState<Topic[]>(topicsCache ?? []);
  useEffect(() => {
    if (topicsCache) return;
    getTopics().then((t) => { topicsCache = t; setTopics(t); }).catch(() => {});
  }, []);
  return topics;
}

/**
 * Өгөгдөл татах ерөнхий hook: loading, error, refresh-ийг нэг дор удирдана.
 * Дэлгэц рүү буцаж ирэх бүрд (focus) дахин татна.
 */
// <T> — generic: ямар ч төрлийн өгөгдөлд ашиглаж болно (захиалга, таротчин ...)
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[], opts: { refetchOnFocus?: boolean } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Анхны focus-ийг алгасахад ашиглана (анхны ачаалал аль хэдийн хийгдсэн)
  const first = useRef(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  // load — skeleton харуулна, refresh — дээрх эргэлдэгч, silent — юу ч харуулахгүй шинэчилнэ
  const run = useCallback(async (mode: 'load' | 'refresh' | 'silent' = 'load') => {
    if (mode === 'load') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    setError(null);
    try {
      setData(await fn());
    } catch (e) {
      // Алдааг монгол мессеж болгож хадгална — дэлгэц ErrorState-ээр харуулна
      setError(friendlyError(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, deps);

  // deps өөрчлөгдөх бүрд (жишээ нь шүүлтүүр солигдоход) дахин татна
  useEffect(() => { run('load'); }, [run]);

  // Дэлгэц рүү буцаж ирэх бүрд ажиллана (жишээ: захиалга төлөөд жагсаалт руу буцахад)
  useFocusEffect(
    useCallback(() => {
      if (first.current) { first.current = false; return; }
      if (opts.refetchOnFocus) run('silent');
    }, [run, opts.refetchOnFocus]),
  );

  // setData — серверийг хүлээлгүй жагсаалтыг гараар шинэчлэхэд (optimistic update)
  return { data, setData, loading, refreshing, error, reload: () => run('load'), refresh: () => run('refresh'), silent: () => run('silent') };
}

/**
 * REALTIME: захиалгын төлөв өөрчлөгдөхөд (жишээ нь webhook «paid» болгоход)
 * апп дахин ачаалалгүйгээр шууд мэдэж авна.
 */
export function useOrderRealtime(filter: string | null, onChange: (row: Partial<Order>) => void) {
  // Хамгийн сүүлийн callback-ийг ref-д хадгална — channel дахин нээгдэхгүй
  const cb = useRef(onChange);
  // Нэг захиалгыг хоёр дэлгэц зэрэг сонсож болно (дэлгэрэнгүй, төлбөр) — сувгийн нэр давхцахгүй байх ёстой
  const uid = useId();
  cb.current = onChange;
  useEffect(() => {
    if (!filter) return;
    const channel = supabase
      // Realtime суваг нээнэ. filter жишээ: `id=eq.<захиалгын id>` эсвэл `user_id=eq.<uid>`
      .channel(`orders:${filter}:${uid}`)
      // orders хүснэгтэд UPDATE болох бүрд шинэ мөрийг (payload.new) callback руу өгнө
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter }, (payload) =>
        cb.current(payload.new as Partial<Order>),
      )
      .subscribe();
    // Дэлгэцээс гарахад сувгийг хаана
    return () => { supabase.removeChannel(channel); };
  }, [filter, uid]);
}

/** Хайлтын үгийг 350мс хүлээгээд илгээнэ (товч бүрт сервер дуудахгүй) */
export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    // Утга өөрчлөгдөх бүрд таймер дахин эхэлнэ; бичиж дуусаад 350мс өнгөрвөл л шинэ утга гарна
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
