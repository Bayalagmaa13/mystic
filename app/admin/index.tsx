import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useRequireAdmin } from '@/hooks';
import { adminListOrders, adminListPayments, adminListUsers, adminStats, type AdminStats } from '@/services/api';
import { dateTime, money, shortDate } from '@/lib/format';
import { glyph, signById } from '@/lib/zodiac';
import { colors, fonts, statusStyle } from '@/lib/theme';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { OrderCard } from '@/components/cards';
import { Avatar, Badge, Card, Chip, EmptyState, ErrorState, Header, ScoreBar, SkeletonList, hashSeed } from '@/components/ui';

type Tab = 'stats' | 'orders' | 'payments' | 'users';
const TABS: { key: Tab; label: string }[] = [
  { key: 'stats', label: 'Статистик' },
  { key: 'orders', label: 'Захиалга' },
  { key: 'payments', label: 'Төлбөр' },
  { key: 'users', label: 'Хэрэглэгч' },
];
const FILTERS = [null, 'paid', 'pending', 'answered', 'cancelled'] as const;

// payments.status → харагдах нэр, өнгө (захиалгын төлөвтэй ижил өнгө)
const PAY_STATUS = {
  pending: statusStyle.pending,
  paid: statusStyle.paid,
  failed: { ...statusStyle.cancelled, label: 'Амжилтгүй' },
};

/** АДМИН: орлого, захиалга, төлбөр, хэрэглэгчийн хяналт */
export default function Admin() {
  const isAdmin = useRequireAdmin();
  const [tab, setTab] = useState<Tab>('stats');
  const [status, setStatus] = useState<string | null>(null);

  // Админ биш үед хүсэлт илгээхгүй
  const stats = useQuery(() => (isAdmin ? adminStats() : Promise.resolve(null)), [isAdmin], { refetchOnFocus: true });
  const orders = useQuery(() => (isAdmin ? adminListOrders(status) : Promise.resolve([])), [isAdmin, status], { refetchOnFocus: true });
  const users = useQuery(() => (isAdmin ? adminListUsers() : Promise.resolve([])), [isAdmin], { refetchOnFocus: true });
  const payments = useQuery(() => (isAdmin ? adminListPayments() : Promise.resolve([])), [isAdmin], { refetchOnFocus: true });
  const q = { stats, orders, payments, users }[tab];

  if (!isAdmin) return null;

  return (
    <Screen scroll refreshing={q.refreshing} onRefresh={q.refresh}>
      <Header title="Админ хэсэг" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }} style={{ marginRight: -20, flexGrow: 0 }}>
        {TABS.map((t) => <Chip key={t.key} label={t.label} active={tab === t.key} onPress={() => setTab(t.key)} />)}
      </ScrollView>

      {tab === 'orders' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }} style={{ marginRight: -20 }}>
          {FILTERS.map((f) => <Chip key={f ?? 'all'} label={f ? statusStyle[f].label : 'Бүгд'} active={status === f} onPress={() => setStatus(f)} />)}
        </ScrollView>
      ) : null}

      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : q.loading ? <SkeletonList count={3} /> : null}

      {tab === 'stats' && stats.data && !stats.error ? <Stats s={stats.data} /> : null}

      {tab === 'orders' && !orders.loading && !orders.error ? (
        orders.data?.length ? orders.data.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            onPress={() => router.push(`/admin/order/${o.id}`)}
            footer={<Txt variant="small">Захиалагч: {o.profiles?.full_name || 'Нэргүй'}</Txt>}
          />
        )) : <EmptyState icon="receipt-outline" title="Захиалга алга" />
      ) : null}

      {tab === 'payments' && !payments.loading && !payments.error ? (
        payments.data?.length ? payments.data.map((p) => (
          <Card key={p.id} style={{ gap: 6 }} onPress={() => router.push(`/admin/order/${p.order_id}`)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Badge {...PAY_STATUS[p.status]} />
              <Txt variant="gold">{money(p.amount)}</Txt>
            </View>
            <Txt variant="bodyStrong">#{p.orders?.order_no ?? '—'} · {p.orders?.profiles?.full_name || 'Нэргүй'}</Txt>
            <Txt variant="small" numberOfLines={1}>QPay: {p.invoice_id ?? 'нэхэмжлэх үүсээгүй'}</Txt>
            <Txt variant="small">{p.paid_at ? `Төлсөн: ${dateTime(p.paid_at)}` : `Үүсгэсэн: ${dateTime(p.created_at)}`}</Txt>
          </Card>
        )) : <EmptyState icon="card-outline" title="Төлбөр алга" />
      ) : null}

      {tab === 'users' && !users.loading && !users.error ? (users.data ?? []).map((u) => {
        const sign = signById(u.zodiac_sign_id);
        return (
          <Card key={u.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
            <Avatar name={u.full_name || 'М'} uri={u.avatar_url} size={44} seed={hashSeed(u.full_name)} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="bodyStrong">{u.full_name || 'Нэргүй'}</Txt>
              <Txt variant="small">{sign ? `${glyph(sign)} ${sign.name} · ` : ''}Бүртгүүлсэн {shortDate(u.created_at)}</Txt>
            </View>
            {u.role === 'admin' ? <Badge label="Админ" fg={colors.gold} /> : null}
          </Card>
        );
      }) : null}
    </Screen>
  );
}

function Stats({ s }: { s: AdminStats }) {
  const max = Math.max(...s.daily.map((d) => d.total), 1); // 0-д хуваахаас сэргийлнэ
  return (
    <>
      <Card highlight style={{ gap: 4 }}>
        <Txt variant="small">Нийт орлого</Txt>
        <Txt style={{ fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: colors.gold }}>{money(s.revenue)}</Txt>
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Tile n={s.orders} label="Захиалга" />
        <Tile n={s.waiting} label="Хариу хүлээж буй" />
        <Tile n={s.users} label="Хэрэглэгч" />
      </View>

      {/* Баганан график: өндөр = тухайн өдрийн орлого / хамгийн их орлого */}
      <Card style={{ gap: 12 }}>
        <Txt variant="h3">Сүүлийн 7 хоногийн орлого</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 150, gap: 8 }}>
          {s.daily.map((d) => (
            <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Txt style={{ fontSize: 10, lineHeight: 14, color: colors.textSoft }}>{d.total ? `${Math.round(d.total / 100) / 10}к` : ''}</Txt>
              <View style={{ width: '70%', height: Math.max(3, (d.total / max) * 100), borderRadius: 4, backgroundColor: d.total ? colors.gold : colors.border }} />
              <Txt style={{ fontSize: 10, lineHeight: 14, color: colors.muted }}>{d.day.slice(5).replace('-', '.')}</Txt>
            </View>
          ))}
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <Txt variant="h3">Захиалга төлвөөр</Txt>
        {(['pending', 'paid', 'answered', 'cancelled'] as const).map((k) => (
          <ScoreBar key={k} label={statusStyle[k].label} value={s.byStatus[k]} max={Math.max(s.orders, 1)} />
        ))}
      </Card>
    </>
  );
}

function Tile({ n, label }: { n: number; label: string }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', gap: 2, padding: 12 }}>
      <Txt style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.gold }}>{n}</Txt>
      <Txt variant="small" style={{ textAlign: 'center', fontSize: 11 }}>{label}</Txt>
    </Card>
  );
}
