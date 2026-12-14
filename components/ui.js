import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../lib/theme';

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Title({ children }) {
  return <Text style={s.h2}>{children}</Text>;
}

export function Button({ title, onPress, color = colors.primary, style, disabled, loading, textStyle }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: color, opacity: disabled || loading ? 0.6 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={[s.btnText, textStyle]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field(props) {
  return (
    <TextInput
      placeholderTextColor="#888"
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      style={[s.input, props.style]}
    />
  );
}

export function Message({ type, children }) {
  if (!children) return null;
  return <Text style={type === 'success' ? s.success : s.error}>{children}</Text>;
}

/** Centered dialog, same look as the web modals. */
export function AppModal({ visible, onClose, title, children, wide }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={[s.modal, wide && { maxWidth: 360 }]}>
          <Text style={s.modalTitle}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
          <Button title="Close" color="red" onPress={onClose} style={{ marginTop: 10 }} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  card: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: colors.card,
  },
  h2: { textAlign: 'center', marginBottom: 20, fontSize: 20, fontWeight: 'bold', color: colors.text },
  btn: { padding: 11, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  input: {
    width: '100%',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    backgroundColor: '#fff',
    color: colors.text,
  },
  success: { color: 'green', textAlign: 'center', marginBottom: 15 },
  error: { color: 'red', textAlign: 'center', marginBottom: 15 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#fff',
    width: '90%',
    maxWidth: 320,
    maxHeight: '80%',
    padding: 15,
    borderRadius: 12,
  },
  modalTitle: { textAlign: 'center', marginBottom: 15, fontSize: 17, fontWeight: 'bold', color: colors.text },
});
