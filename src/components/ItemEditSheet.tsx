import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { CATEGORIES } from '../lib/categories';
import { formatQuantity, parseNumber } from '../lib/listLogic';
import { colors } from '../theme';
import type { CategoryId, Item, Unit } from '../types';
import { Button, Chip, inputStyle, Label, Sheet } from './ui';

const UNITS: Unit[] = ['un', 'kg', 'g', 'L', 'ml', 'pct', 'cx', 'dz'];

interface Props {
  item: Item | null;
  onClose: () => void;
  onSave: (patch: Partial<Item>) => void;
  onDelete: () => void;
}

export function ItemEditSheet({ item, onClose, onSave, onDelete }: Props) {
  return (
    <Sheet visible={!!item} onClose={onClose} title="Editar item">
      {/* key: o formulário é recriado (com os valores do item) a cada item aberto */}
      {item && <ItemForm key={item.id} item={item} onSave={onSave} onDelete={onDelete} />}
    </Sheet>
  );
}

function ItemForm({ item, onSave, onDelete }: Omit<Props, 'item' | 'onClose'> & { item: Item }) {
  const [name, setName] = useState(item.name);
  const [qty, setQty] = useState(formatQuantity(item.quantity));
  const [unit, setUnit] = useState<Unit>(item.unit);
  const [category, setCategory] = useState<CategoryId>(item.category);
  const [price, setPrice] = useState(item.price ? item.price.toFixed(2).replace('.', ',') : '');
  const [note, setNote] = useState(item.note ?? '');

  const save = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      quantity: parseNumber(qty) || 1,
      unit,
      category,
      price: parseNumber(price),
      note: note.trim() || undefined,
    });
  };

  const stepQty = (delta: number) => {
    const current = parseNumber(qty) ?? 1;
    const step = unit === 'kg' || unit === 'L' ? 0.5 : 1;
    setQty(formatQuantity(Math.max(step, current + delta * step)));
  };

  return (
    <>
      <Label>Produto</Label>
      <TextInput value={name} onChangeText={setName} style={inputStyle} placeholderTextColor={colors.textDim} testID="edit-name" />

      <Label>Quantidade</Label>
      <View style={styles.qtyRow}>
        <Button title="−" variant="ghost" onPress={() => stepQty(-1)} style={styles.stepBtn} accessibilityLabel="Diminuir" />
        <TextInput value={qty} onChangeText={setQty} keyboardType="decimal-pad" style={[inputStyle, styles.qtyInput]} testID="edit-qty" />
        <Button title="+" variant="ghost" onPress={() => stepQty(1)} style={styles.stepBtn} accessibilityLabel="Aumentar" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {UNITS.map((u) => (
          <Chip key={u} label={u} selected={unit === u} onPress={() => setUnit(u)} />
        ))}
      </ScrollView>

      <Label>Categoria</Label>
      <View style={styles.wrap}>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={`${c.emoji} ${c.label}`} color={c.color} selected={category === c.id} onPress={() => setCategory(c.id)} />
        ))}
      </View>

      <Label>Preço unitário (opcional)</Label>
      <TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="R$ 0,00" placeholderTextColor={colors.textDim} style={inputStyle} testID="edit-price" />

      <Label>Observação</Label>
      <TextInput value={note} onChangeText={setNote} placeholder="Ex.: marca preferida, sem lactose…" placeholderTextColor={colors.textDim} style={inputStyle} />

      <View style={styles.actions}>
        <Button title="Excluir" variant="danger" onPress={onDelete} style={{ flex: 1 }} />
        <Button title="Salvar" onPress={save} style={{ flex: 2 }} testID="edit-save" />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  qtyRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  stepBtn: { width: 48 },
  qtyInput: { flex: 1, textAlign: 'center' },
  chips: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
