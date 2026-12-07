import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import ReorderableList, { useIsActive, useReorderableDrag, type ReorderableListReorderEvent } from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemEditSheet } from '../../components/ItemEditSheet';
import { ItemRow } from '../../components/ItemRow';
import { Button, Chip, ProgressBar, Sheet } from '../../components/ui';
import { CATEGORIES, guessCategory } from '../../lib/categories';
import { buildSections, formatMoney, getStats, parseQuickAdd, type ItemSection } from '../../lib/listLogic';
import { useListsStore } from '../../store/useListsStore';
import { colors, radius, spacing } from '../../theme';
import type { CategoryId, Item, SortMode } from '../../types';

const SORT_OPTIONS: { mode: SortMode; label: string }[] = [
  { mode: 'manual', label: '✋ Minha ordem' },
  { mode: 'category', label: '🗂️ Por corredor' },
  { mode: 'name', label: '🔤 A–Z' },
];

type RowHandlers = {
  onToggle: (id: string) => void;
  onEdit: (item: Item) => void;
  onIncrement: (item: Item, delta: number) => void;
};

/** Linha arrastável: precisa estar dentro do ReorderableList para usar os hooks. */
const DraggableRow = memo(function DraggableRow({ item, ...handlers }: RowHandlers & { item: Item }) {
  const drag = useReorderableDrag();
  const active = useIsActive();
  const startDrag = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    drag();
  }, [drag]);
  return <ItemRow item={item} {...handlers} onDrag={startDrag} isDragging={active} />;
});

function SectionHeader({ section }: { section: Pick<ItemSection, 'title' | 'emoji' | 'color'> & { count: number } }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionDot, { backgroundColor: section.color }]} />
      <Text style={styles.sectionTitle}>
        {section.emoji} {section.title}
      </Text>
      <Text style={styles.sectionCount}>{section.count}</Text>
    </View>
  );
}

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const list = useListsStore((s) => s.lists.find((l) => l.id === id));
  const { addItem, toggleItem, updateItem, removeItem, clearChecked, uncheckAll, updateList, reorderItems } = useListsStore.getState();

  const [text, setText] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const sections = useMemo(() => (list ? buildSections(list, searching ? query : '') : []), [list, query, searching]);
  const stats = useMemo(() => getStats(list?.items ?? []), [list?.items]);
  // Modo "Minha ordem" sem busca: lista arrastável com os pendentes e "No carrinho" no rodapé.
  const draggable = list?.sortMode === 'manual' && !searching;
  const pending = useMemo(() => (list?.items ?? []).filter((i) => !i.checked), [list?.items]);
  const checkedSection = sections.find((s) => s.key === 'checked');
  const suggested = text.trim() ? guessCategory(parseQuickAdd(text).name) : null;
  const activeCategory = category ?? suggested;

  // Sem useCallback manual: o React Compiler (ativo no Expo) memoiza estas funções.
  const onToggle = (itemId: string) => {
    if (!id) return;
    Haptics.selectionAsync().catch(() => {});
    toggleItem(id, itemId);
  };

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => {
    if (id) reorderItems(id, from, to);
  };

  const onIncrement = (item: Item, delta: number) => {
    if (!id) return;
    const step = item.unit === 'kg' || item.unit === 'L' ? 0.5 : 1;
    const next = Math.round((item.quantity + delta * step) * 100) / 100;
    if (next <= 0) return;
    updateItem(id, item.id, { quantity: next });
  };

  if (!list || !id) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Lista' }} />
        <Text style={styles.muted}>Lista não encontrada.</Text>
        <Button title="Voltar" variant="ghost" onPress={() => router.back()} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const submit = () => {
    const parsed = parseQuickAdd(text);
    if (!parsed.name) return;
    addItem(id, { ...parsed, category: category ?? undefined });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setText('');
    setCategory(null);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: `${list.emoji} ${list.name}`,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable hitSlop={10} onPress={() => { setSearching((v) => !v); setQuery(''); }} accessibilityLabel="Buscar">
                <Text style={styles.headerIcon}>🔍</Text>
              </Pressable>
              <Pressable hitSlop={10} onPress={() => setMenuOpen(true)} accessibilityLabel="Opções da lista">
                <Text style={[styles.headerIcon, { fontWeight: '900' }]}>⋯</Text>
              </Pressable>
            </View>
          ),
        }}
      />

      {/* Barra de adicionar item */}
      <View style={styles.addBox}>
        {searching ? (
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar na lista…"
            placeholderTextColor={colors.textDim}
            style={styles.addInput}
            autoFocus
            testID="search-input"
          />
        ) : (
          <View style={styles.addRow}>
            <TextInput
              testID="add-input"
              value={text}
              onChangeText={setText}
              placeholder="Adicionar item (ex.: 2 kg arroz)"
              placeholderTextColor={colors.textDim}
              style={[styles.addInput, { flex: 1 }]}
              returnKeyType="done"
              submitBehavior="submit"
              onSubmitEditing={submit}
            />
            <Pressable testID="add-button" onPress={submit} style={[styles.addBtn, !text.trim() && { opacity: 0.4 }]} disabled={!text.trim()} accessibilityLabel="Adicionar">
              <Text style={styles.addBtnText}>＋</Text>
            </Pressable>
          </View>
        )}
        {!searching && !!text.trim() && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.catRow}>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} label={`${c.emoji} ${c.label}`} color={c.color} selected={activeCategory === c.id} onPress={() => setCategory(c.id)} />
            ))}
          </ScrollView>
        )}
      </View>

      {/* Ordenação */}
      <View style={styles.sortRow}>
        {SORT_OPTIONS.map((o) => (
          <Chip key={o.mode} label={o.label} selected={list.sortMode === o.mode} onPress={() => updateList(id, { sortMode: o.mode })} />
        ))}
      </View>

      {draggable ? (
        <ReorderableList
          data={pending}
          keyExtractor={(i) => i.id}
          onReorder={onReorder}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 110 + insets.bottom, flexGrow: 1 }}
          ListHeaderComponent={pending.length ? <SectionHeader section={{ title: 'Para comprar', emoji: '📝', color: colors.primary, count: pending.length }} /> : undefined}
          renderItem={({ item }) => <DraggableRow item={item} onToggle={onToggle} onEdit={setEditing} onIncrement={onIncrement} />}
          ListFooterComponent={
            checkedSection ? (
              <View>
                <SectionHeader section={{ ...checkedSection, count: checkedSection.data.length }} />
                {checkedSection.data.map((item) => (
                  <ItemRow key={item.id} item={item} onToggle={onToggle} onEdit={setEditing} onIncrement={onIncrement} />
                ))}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            checkedSection ? undefined : (
              <View style={[styles.center, { flex: 1, paddingTop: 60 }]}>
                <Text style={{ fontSize: 48 }}>{searching ? '🔎' : list.hideChecked && stats.checked ? '✅' : '📝'}</Text>
                <Text style={styles.muted}>
                  {searching
                    ? 'Nada encontrado.'
                    : list.hideChecked && stats.checked
                      ? 'Itens comprados estão ocultos.'
                      : 'Lista vazia. Adicione o primeiro item acima!'}
                </Text>
              </View>
            )
          }
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(i) => i.id}
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: 110 + insets.bottom, flexGrow: 1 }}
          renderSectionHeader={({ section }) => <SectionHeader section={{ ...section, count: section.data.length }} />}
          renderItem={({ item }) => <ItemRow item={item} onToggle={onToggle} onEdit={setEditing} onIncrement={onIncrement} />}
          ListEmptyComponent={
            <View style={[styles.center, { flex: 1, paddingTop: 60 }]}>
              <Text style={{ fontSize: 48 }}>{searching ? '🔎' : list.hideChecked && stats.checked ? '✅' : '📝'}</Text>
              <Text style={styles.muted}>
                {searching
                  ? 'Nada encontrado.'
                  : list.hideChecked && stats.checked
                    ? 'Itens comprados estão ocultos.'
                    : 'Lista vazia. Adicione o primeiro item acima!'}
              </Text>
            </View>
          }
        />
      )}

      {/* Rodapé com progresso e total */}
      {stats.total > 0 && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.footerTop}>
            <Text style={styles.footerText} testID="progress-text">
              {stats.checked}/{stats.total} no carrinho
            </Text>
            {stats.estimatedTotal > 0 && (
              <Text style={styles.footerText}>
                {formatMoney(stats.cartTotal)} <Text style={styles.muted}>/ {formatMoney(stats.estimatedTotal)}</Text>
              </Text>
            )}
          </View>
          <ProgressBar value={stats.progress} color={list.color} height={8} />
        </View>
      )}

      <ItemEditSheet
        item={editing}
        onClose={() => setEditing(null)}
        onSave={(patch) => {
          if (editing) updateItem(id, editing.id, patch);
          setEditing(null);
        }}
        onDelete={() => {
          if (editing) removeItem(id, editing.id);
          setEditing(null);
        }}
      />

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} title="Organizar lista">
        <Button
          title={list.hideChecked ? '👁️  Mostrar itens comprados' : '🙈  Ocultar itens comprados'}
          variant="ghost"
          onPress={() => { updateList(id, { hideChecked: !list.hideChecked }); setMenuOpen(false); }}
        />
        <Button title="↩️  Desmarcar todos" variant="ghost" onPress={() => { uncheckAll(id); setMenuOpen(false); }} />
        <Button
          title={`🧹  Remover comprados (${stats.checked})`}
          variant="danger"
          disabled={!stats.checked}
          onPress={() => {
            setMenuOpen(false);
            Alert.alert('Remover comprados', `Remover ${stats.checked} itens já marcados?`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Remover', style: 'destructive', onPress: () => clearChecked(id) },
            ]);
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  headerIcon: { color: colors.text, fontSize: 20 },
  addBox: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  addRow: { flexDirection: 'row', gap: spacing.sm },
  addInput: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
  },
  addBtn: { width: 50, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  addBtnText: { color: colors.onPrimary, fontSize: 24, fontWeight: '900' },
  catRow: { gap: 8 },
  sortRow: { flexDirection: 'row', gap: 8, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  sectionDot: { width: 4, height: 16, borderRadius: 2 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: '800', flex: 1 },
  sectionCount: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  footerTop: { flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { color: colors.text, fontWeight: '700', fontSize: 14 },
});
