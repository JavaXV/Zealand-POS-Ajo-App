import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field, Message } from '../components/ui';
import { useAuth } from '../lib/auth';
import { colors } from '../lib/theme';

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const verify = async () => {
    setBusy(true);
    setError('');
    try {
      await signIn(code.trim());
      // Stack.Protected swaps login -> (app) (customer dashboard) automatically
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <Card style={s.card}>
            <Image source={require('../assets/zealand.png')} style={s.logo} resizeMode="contain" />
            <Text style={s.title}>Verify Access Code</Text>

            <Message>{error}</Message>

            <Field
              secureTextEntry
              placeholder="Enter Access Code"
              value={code}
              onChangeText={setCode}
              onSubmitEditing={verify}
              returnKeyType="go"
            />
            <Button title="Verify" onPress={verify} loading={busy} disabled={!code.trim()} />
            {/* <Button
              title="Create New Account"
              color={colors.green}
              onPress={() => router.push('/register')}
              style={{ marginTop: 10 }}
            /> */}
            <Button title="POS Agent Login" color="#2456a6" onPress={() => router.push('/pos-login')} style={{ marginTop: 10 }} />
            {/* <Button title="Register POS Account" color="#52616b" onPress={() => router.push('/pos-register')} style={{ marginTop: 8 }} /> */}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 15, alignItems: 'center' },
  card: { width: '100%', maxWidth: 360, padding: 16 },
  logo: { width: 90, height: 60, alignSelf: 'center', marginBottom: 20 },
  title: { textAlign: 'center', marginBottom: 20, fontSize: 20, fontWeight: 'bold', color: colors.text },
});