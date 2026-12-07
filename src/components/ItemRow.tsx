import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getCategory } from '../lib/categories';
import { formatMoney, formatQuantity, itemTotal } from '../lib/listLogic';
import { colors, radius, spacing } from '../theme';
import type { Item } from '../types';

interface Props {
  item: Item;
  onToggle: (id: string) => void;
  onEdit: (item: Item) => void;
  onIncrement: (item: Item, delta: number) => void;
  /** Quando presente, mostra a alça ≡ e o toque longo inicia o arrasto. */
  onDrag?: () => void;
  isDragging?: boolean;
}

function ItemRowBase({ item, onToggle, onEdit, onIncrement, onDrag, isDragging }: Props) {
  const cat = getCategory(item.category);
  const total = itemTotal(item);
  return (
    <View style={[styles.row, item.checked && styles.rowChecked, isDragging && styles.rowDragging]}>
      <Pressable
        onPress={() => onToggle(item.id)}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.checked }}
        accessibilityLabel={item.name}
        testID={`toggle-${item.name}`}
        style={[styles.check, { borderColor: item.checked ? colors.primary : cat.color }, item.checked && styles.checkOn]}
      >
        {item.checked && <Text style={styles.checkMark}>✓</Text>}
      </Pressable>

      <Pressable style={styles.body} onPress={() => onEdit(item)} onLongPress={onDrag ?? (() => onToggle(item.id))}
        delayLongPress={onDrag ? 250 : 500} testID={`edit-${item.name}`}>
        <Text style={[styles.name, item.checked && styles.nameChecked]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatQuantity(item.quantity)} {item.unit}
          {item.price ? `  ·  ${formatMoney(total)}` : ''}
          {item.note ? `  ·  ${item.note}` : ''}
        </Text>
      </Pressable>

      {!item.checked && (
        <View style={styles.stepper}>
          <Pressable onPress={() => onIncrement(item, -1)} hitSlop={6} style={styles.stepBtn} accessibilityLabel={`Diminuir ${item.name}`}>
            <Text style={styles.stepText}>−</Text>
          </Pressable>
          <Pressable onPress={() => onIncrement(item, 1)} hitSlop={6} style={styles.stepBtn} accessibilityLabel={`Aumentar ${item.name}`}>
            <Text style={styles.stepText}>+</Text>
          </Pressable>
        </View>
      )}

      {onDrag && (
        <Pressable
          onPressIn={onDrag}
          hitSlop={10}
          style={styles.handle}
          accessibilityLabel={`Arrastar ${item.name}`}
          testID={`drag-${item.name}`}
        >
          <Text style={styles.handleText}>≡</Text>
        </Pressable>
      )}
    </View>
  );
}

export const ItemRow = memo(ItemRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginHorizontal: spacing.lg,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  rowChecked: { opacity: 0.55 },
  rowDragging: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt, elevation: 8 },
  handle: { paddingHorizontal: 4, paddingVertical: 6, marginRight: -4 },
  handleText: { color: colors.textMuted, fontSize: 22, fontWeight: '700' },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.primary },
  checkMark: { color: colors.onPrimary, fontWeight: '900', fontSize: 15 },
  body: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  nameChecked: { textDecorationLine: 'line-through', color: colors.textMuted },
  meta: { color: colors.textMuted, fontSize: 12.5, marginTop: 2 },
  stepper: { flexDirection: 'row', gap: 4 },
  stepBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: colors.text, fontSize: 18, fontWeight: '700' },
});
