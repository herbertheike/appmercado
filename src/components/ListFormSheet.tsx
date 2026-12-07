import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LIST_COLORS, LIST_EMOJIS } from '../store/useListsStore';
import { colors } from '../theme';
import { Button, inputStyle, Label, Sheet } from './ui';

export interface ListFormValues {
  name: string;
  color: string;
  emoji: string;
}

interface Props {
  visible: boolean;
  title: string;
  initial?: Partial<ListFormValues>;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (values: ListFormValues) => void;
}

export function ListFormSheet({ visible, title, initial, submitLabel = 'Salvar', onClose, onSubmit }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {/* montado só enquanto aberto: cada abertura começa com os valores de `initial` */}
      {visible && <ListForm initial={initial} submitLabel={submitLabel} onSubmit={onSubmit} />}
    </Sheet>
  );
}

function ListForm({ initial, submitLabel, onSubmit }: Pick<Props, 'initial' | 'onSubmit'> & { submitLabel: string }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? LIST_COLORS[0]);
  const [emoji, setEmoji] = useState(initial?.emoji ?? LIST_EMOJIS[0]);

  const submit = () => {
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), color, emoji });
  };

  return (
    <>
      <Label>Nome</Label>
      <TextInput
        testID="list-name-input"
        value={name}
        onChangeText={setName}
        placeholder="Ex.: Compras do mês"
        placeholderTextColor={colors.textDim}
        style={inputStyle}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Label>Ícone</Label>
      <View style={styles.row}>
        {LIST_EMOJIS.map((e) => (
          <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emoji, emoji === e && { borderColor: color, backgroundColor: `${color}22` }]} accessibilityLabel={`Ícone ${e}`}>
            <Text style={{ fontSize: 22 }}>{e}</Text>
          </Pressable>
        ))}
      </View>
      <Label>Cor</Label>
      <View style={styles.row}>
        {LIST_COLORS.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            accessibilityLabel={`Cor ${c}`}
            style={[styles.color, { backgroundColor: c }, color === c && styles.colorSelected]}
          />
        ))}
      </View>
      <Button title={submitLabel} onPress={submit} disabled={!name.trim()} testID="list-submit" style={{ marginTop: 8 }} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  emoji: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt },
  color: { width: 34, height: 34, borderRadius: 17 },
  colorSelected: { borderWidth: 3, borderColor: colors.text },
});
