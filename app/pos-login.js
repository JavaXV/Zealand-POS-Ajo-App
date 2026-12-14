import { useState } from 'react';
import {
    Image,
    ScrollView,
    StyleSheet,
    View
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Field, Message, Title } from '../components/ui';
import { api, setAuthToken } from '../lib/api';
import { colors } from '../lib/theme';

export default function PosLogin() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');

    try {
      const r = await api.posLogin(phone.trim(), password);

      setAuthToken(r.token);

      await AsyncStorage.setItem('pos_token', r.token);
      await AsyncStorage.setItem(
        'pos_agent',
        JSON.stringify(r.agent)
      );

      router.replace('/pos');

    } catch (e) {
      setError(e.message);

    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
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

          <Title>POS Agent Login</Title>

          <Message>{error}</Message>

          <Field
            placeholder="Phone number"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <Field
            placeholder="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Button
            title="Login"
            onPress={submit}
            loading={busy}
            disabled={!phone || !password}
          />

          {/* POS Agent Registration */}
          <Button
            title="Create POS Account"
            color="#52616b"
            onPress={() => router.push('/pos-register')}
            style={{ marginTop: 10 }}
          />

          {/* Register New Customer */}
          <Button
            title="Register New Customer"
            color="#2563eb"
            onPress={() => router.push('/register')}
            style={{ marginTop: 10 }}
          />

        </Card>
      </ScrollView>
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
    maxWidth: 420,
    alignSelf: 'center'
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    marginTop: 10
  },

  logo: {
    width: 160,
    height: 90
  }
});