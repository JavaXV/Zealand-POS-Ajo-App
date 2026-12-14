import { Drawer } from 'expo-router/drawer';
import DrawerContent from '../../components/DrawerContent';
import { DashboardProvider } from '../../lib/dashboard';
import { colors } from '../../lib/theme';

export default function AppLayout() {
  return (
    <DashboardProvider>
      <Drawer
        drawerContent={(props) => <DrawerContent {...props} />}
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: '#fff',
          drawerStyle: { backgroundColor: colors.navy, width: 230 },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Drawer.Screen name="index" options={{ title: 'Dashboard' }} />
        <Drawer.Screen name="transactions" options={{ title: 'Transaction History' }} />
        <Drawer.Screen name="passbook" options={{ title: 'My Passbook' }} />
      </Drawer>
    </DashboardProvider>
  );
}
