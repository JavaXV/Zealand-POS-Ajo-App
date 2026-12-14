import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Message, Title } from '../../components/ui';
import { useDashboard } from '../../lib/dashboard';
import { money } from '../../lib/format';
import { colors } from '../../lib/theme';

export default function Transactions() {
  const { data, loading, refresh } = useDashboard();
  const summary = data?.withdrawSummary ?? [];

  return (
    <ScrollView
      contentContainerStyle={s.scroll}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <Card>
        <Title>Transaction History Summary</Title>

        {summary.length ? (
          summary.map((row) => (
            <View key={row.pageNumber} style={s.panel}>
              <Text style={s.bold}>PageNumber ➜ {row.pageNumber}</Text>

              <Text style={s.label}>Deposit:</Text>
              <Text style={[s.bold, { color: 'green' }]}>₦{money(row.totalDeposit)}</Text>

              <Text style={s.label}>Withdraw:</Text>
              <Text style={[s.bold, { color: 'red' }]}>₦{money(row.totalWithdraw)}</Text>

              <Text style={s.label}>Status:</Text>
              {row.totalWithdraw > 0 ? (
                <Text style={[s.bold, { color: 'red' }]}>Withdrawn</Text>
              ) : (
                <Text style={[s.bold, { color: 'green' }]}>Active</Text>
              )}
            </View>
          ))
        ) : (
          <Message>{loading ? 'Loading…' : 'No Transaction History Found'}</Message>
        )}
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { padding: 15, width: '100%', maxWidth: 400, alignSelf: 'center' },
  panel: {
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.panel,
  },
  label: { marginTop: 10, color: colors.text, fontSize: 13 },
  bold: { fontWeight: 'bold', fontSize: 13, color: colors.text },
});
