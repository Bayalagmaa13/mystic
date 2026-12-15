import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useRequireAdmin } from '@/hooks';
import { adminAnswerOrder, friendlyError, getOrder } from '@/services/api';
import { dateTime, money } from '@/lib/format';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Card, ErrorState, Header, SkeletonList, StatusBadge } from '@/components/ui';

/** АДМИН: төлөгдсөн захиалгын асуултад хариулна (paid → answered) */
export default function AdminOrder() {
  const isAdmin = useRequireAdmin();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery(() => getOrder(id), [id]);
  const o = q.data;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [cards, setCards] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (!isAdmin) return null;
  const questions = o?.order_questions ?? [];

  async function save() {
    // Бүх асуултад хариулсан эсэхийг шалгана
    if (questions.some((x) => (answers[x.id] ?? '').trim().length < 10)) {
      return Alert.alert('Анхаар', 'Асуулт бүрийн хариулт хамгийн багадаа 10 тэмдэгт байна');
    }
    setSaving(true);
    try {
      await adminAnswerOrder(id, questions.map((x) => ({ id: x.id, answer: answers[x.id], card: cards[x.id] ?? '' })));
      Alert.alert('Илгээгдлээ', 'Хариулт хэрэглэгчид харагдана.');
      router.back();
    } catch (e) {
      Alert.alert('Алдаа', friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen scroll refreshing={q.refreshing} onRefresh={q.refresh} footer={o?.status === 'paid' ? <Button title="Хариулт илгээх" icon="send" loading={saving} onPress={save} /> : undefined}>
      <Header title={o ? `#${o.order_no}` : 'Захиалга'} />
      {q.loading ? <SkeletonList count={2} /> : q.error || !o ? (
        <ErrorState message={q.error ?? 'Захиалга олдсонгүй'} onRetry={q.reload} />
      ) : (
        <>
          <Card style={{ gap: 6 }}>
            <StatusBadge status={o.status} />
            <Txt variant="bodyStrong">{o.tarot_readers?.name} · {o.topics?.name}</Txt>
            <Txt variant="small">{o.question_count} асуулт · {money(o.total_amount)} · {dateTime(o.created_at)}</Txt>
            {o.paid_at ? <Txt variant="small">Төлсөн: {dateTime(o.paid_at)}</Txt> : null}
          </Card>
          {questions.map((x) => (
            <View key={x.id} style={{ gap: 8 }}>
              <Card highlight style={{ gap: 4 }}>
                <Txt variant="small">{x.position}-р асуулт</Txt>
                <Txt>{x.question}</Txt>
              </Card>
              {o.status === 'paid' ? (
                <>
                  <Input label="Буусан хөзөр" value={cards[x.id] ?? ''} onChangeText={(v) => setCards((c) => ({ ...c, [x.id]: v }))} placeholder="Жишээ нь: Од" maxLength={60} />
                  <Input label="Хариулт" value={answers[x.id] ?? ''} onChangeText={(v) => setAnswers((a) => ({ ...a, [x.id]: v }))} multiline maxLength={1000} />
                </>
              ) : x.answer ? <Card><Txt>{x.answer}</Txt></Card> : null}
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}
