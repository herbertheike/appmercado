import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListFormSheet } from '../components/ListFormSheet';
import { Button, ProgressBar, Sheet } from '../components/ui';
import { formatMoney, getStats } from '../lib/listLogic';
import { useListsStore } from '../store/useListsStore';
import { colors, radius, spacing } from '../theme';
import type { ShoppingList } from '../types';

export default function ListsScreen() {
  const insets = useSafeAreaInsets();
  const lists = useListsStore((s) => s.lists);
  const createList = useListsStore((s) => s.createList);
  const updateList = useListsStore((s) => s.updateList);
  const deleteList = useListsStore((s) => s.deleteList);
  const duplicateList = useListsStore((s) => s.duplicateList);
  const moveList = useListsStore((s) => s.moveList);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ShoppingList | null>(null);
  const [menuFor, setMenuFor] = useState<ShoppingList | null>(null);

  const confirmDelete = (list: ShoppingList) => {
    setMenuFor(null);
    Alert.alert('Excluir lista', `Excluir "${list.name}" e seus ${list.items.length} itens?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteList(list.id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={lists}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 + insets.bottom, gap: spacing.md, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🛒</Text>
            <Text style={styles.emptyTitle}>Nenhuma lista ainda</Text>
            <Text style={styles.emptyText}>Crie sua primeira lista de compras — mercado do mês, churrasco, feira…</Text>
          </View>
        }
        renderItem={({ item: list }) => {
          const stats = getStats(list.items);
          const done = stats.total > 0 && stats.checked === stats.total;
          return (
            <Pressable
              testID={`list-card-${list.name}`}
              onPress={() => router.push({ pathname: '/list/[id]', params: { id: list.id } })}
              onLongPress={() => setMenuFor(list)}
              style={({ pressed }) => [styles.card, { borderLeftColor: list.color }, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.cardEmoji}>{list.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{list.name}</Text>
                  <Text style={styles.cardMeta}>
                    {stats.total === 0
                      ? 'Lista vazia'
                      : done
                        ? 'Tudo comprado! 🎉'
                        : `${stats.checked} de ${stats.total} itens`}
                    {stats.estimatedTotal > 0 ? `  ·  ${formatMoney(stats.estimatedTotal)}` : ''}
                  </Text>
                </View>
                <Pressable hitSlop={10} onPress={() => setMenuFor(list)} accessibilityLabel={`Opções de ${list.name}`} style={styles.more}>
                  <Text style={styles.moreText}>⋯</Text>
                </Pressable>
              </View>
              <ProgressBar value={stats.progress} color={list.color} />
            </Pressable>
          );
        }}
      />

      <Pressable
        testID="new-list-fab"
        style={[styles.fab, { bottom: insets.bottom + spacing.xl }]}
        onPress={() => setCreating(true)}
        accessibilityLabel="Nova lista"
      >
        <Text style={styles.fabText}>＋  Nova lista</Text>
      </Pressable>

      <ListFormSheet
        visible={creating}
        title="Nova lista"
        submitLabel="Criar lista"
        initial={{ color: undefined }}
        onClose={() => setCreating(false)}
        onSubmit={(v) => {
          const id = createList(v.name, { color: v.color, emoji: v.emoji });
          setCreating(false);
          router.push({ pathname: '/list/[id]', params: { id } });
        }}
      />

      <ListFormSheet
        visible={!!editing}
        title="Editar lista"
        initial={editing ?? undefined}
        onClose={() => setEditing(null)}
        onSubmit={(v) => {
          if (editing) updateList(editing.id, v);
          setEditing(null);
        }}
      />

      <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor ? `${menuFor.emoji} ${menuFor.name}` : ''}>
        <Button title="✏️  Renomear / personalizar" variant="ghost" onPress={() => { setEditing(menuFor); setMenuFor(null); }} />
        <Button title="📋  Duplicar lista" variant="ghost" onPress={() => { if (menuFor) duplicateList(menuFor.id); setMenuFor(null); }} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="⬆️  Subir" variant="ghost" style={{ flex: 1 }} onPress={() => menuFor && moveList(menuFor.id, -1)} />
          <Button title="⬇️  Descer" variant="ghost" style={{ flex: 1 }} onPress={() => menuFor && moveList(menuFor.id, 1)} />
        </View>
        <Button title="🗑️  Excluir lista" variant="danger" onPress={() => menuFor && confirmDelete(menuFor)} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 5,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardEmoji: { fontSize: 28 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  cardMeta: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  more: { padding: 4 },
  moreText: { color: colors.textMuted, fontSize: 22, fontWeight: '900' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl, gap: spacing.sm },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderRadius: radius.pill,
    elevation: 6,
  },
  fabText: { color: colors.onPrimary, fontWeight: '800', fontSize: 16 },
});
