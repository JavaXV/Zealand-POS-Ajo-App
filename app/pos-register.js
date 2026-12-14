import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Field, Message, Title } from '../components/ui';
import { api } from '../lib/api';
import { colors } from '../lib/theme';

export default function PosRegister() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [createddate, setCreateddate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const r = await api.posRegister({
        name,
        address,
        phone,
        password,
        createddate
      });

      setSuccess(r.message || 'Registration submitted.');

    } catch (e) {
      setError(e.message);

    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={s.wrap}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={s.card}>

            {/* Zealand Logo */}
            <View style={s.logoContainer}>
              <Image
                source={require('../assets/zealand.png')}
                style={s.logo}
                resizeMode="contain"
              />
            </View>

            <Title>POS Account Registration</Title>

            <Message>{error}</Message>
            <Message type="success">{success}</Message>

            <Text style={s.label}>Full name</Text>
            <Field
              placeholder="Full name"
              value={name}
              onChangeText={setName}
            />

            <Text style={s.label}>Address</Text>
            <Field
              placeholder="Address"
              value={address}
              onChangeText={setAddress}
            />

            <Text style={s.label}>Phone number</Text>
            <Field
              placeholder="Phone number"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={s.label}>Password</Text>
            <Field
              placeholder="At least 8 characters"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Text style={s.label}>Created date (YYYY-MM-DD)</Text>
            <Field
              placeholder="YYYY-MM-DD"
              value={createddate}
              onChangeText={setCreateddate}
            />

            <Button
              title="Register POS Account"
              onPress={submit}
              loading={busy}
              disabled={
                !name ||
                !address ||
                !phone ||
                !password ||
                !createddate
              }
            />

            {/* Existing POS Login */}
            <Button
              title="Already registered? POS Login"
              color="#52616b"
              onPress={() => router.push('/pos-login')}
              style={{ marginTop: 10 }}
            />

            {/* Customer Login Link */}
            <Button
              title="Customer Login"
              color="#2563eb"
              onPress={() => router.push('/login')}
              style={{ marginTop: 10 }}
            />

          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg
  },

  wrap: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16
  },

  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center'
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 20
  },

  logo: {
    width: 160,
    height: 90
  },

  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 5
  }
});