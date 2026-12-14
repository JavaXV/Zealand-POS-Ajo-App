import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
//import { DrawerContentScrollView } from '@react-navigation/drawer';
// import { Stack } from 'expo-router';
import { useRouter } from 'expo-router';
import { DrawerContentScrollView } from 'expo-router/drawer';
import { useAuth } from '../lib/auth';
import { notify } from '../lib/notify';
import { colors } from '../lib/theme';

const ITEMS = [
  { label: '🏠 Dashboard', route: 'index', href: '/' },
  { label: '➕ Transaction History', route: 'transactions', href: '/transactions' },
  { label: '📖 Passbook', route: 'passbook', href: '/passbook' },
];

const COMING_SOON = ['📢 Complain', '❓ Enquiring', '📱 Video Training'];

export default function DrawerContent({ navigation, state }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const active = state.routes[state.index]?.name;

  const go = (href) => {
    navigation.closeDrawer();
    router.navigate(href);
  };

  return (
    <DrawerContentScrollView contentContainerStyle={s.wrap}>
      <View style={s.header}>
        <Image source={require('../assets/zealand.png')} style={s.logo} />
        <Text style={s.brand}>Zealand</Text>
      </View>

      {ITEMS.map((it) => (
        <Item key={it.route} label={it.label} active={active === it.route} onPress={() => go(it.href)} />
      ))}

      {COMING_SOON.map((label) => (
        <Item key={label} label={label} onPress={() => notify('Coming soon', `${label.slice(2)} is not available yet.`)} />
      ))}

      <Item
        label="🚪 Logout"
        onPress={() => {
          navigation.closeDrawer();
          signOut();
        }}
      />
    </DrawerContentScrollView>
  );
}

function Item({ label, onPress, active }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.item, (active || pressed) && { backgroundColor: colors.primary }]}
    >
      <Text style={s.itemText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 12 },
  header: { alignItems: 'center', marginBottom: 25 },
  logo: { width: 70, height: 70, borderRadius: 35 },
  brand: { color: '#fff', marginTop: 10, fontSize: 17, fontWeight: 'bold' },
  item: {
    padding: 10,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: colors.navyItem,
  },
  itemText: { color: '#fff', fontSize: 13 },
});
