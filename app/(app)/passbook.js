import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDashboard } from '../../lib/dashboard';
import { colors } from '../../lib/theme';
import { Card, Message } from '../../components/ui';
import PassbookSheet from '../../components/PassbookSheet';

export default function Passbook() {
  const { data, loading, refresh } = useDashboard();
  const [selected, setSelected] = useState(0);

  const pages = data?.passbook ?? [];
  const page = pages[Math.min(selected, pages.length - 1)];

  return (
    <ScrollView
      contentContainerStyle={s.scroll}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      {!page ? (
        <Card>
          <Message>
            {loading ? 'Loading…' : 'No passbook found. Add an initial deposit first.'}
          </Message>
        </Card>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {pages.map((p, i) => (
              <Pressable
                key={p.pageNumber}
                onPress={() => setSelected(i)}
                style={[s.chip, i === selected && s.chipActive]}
              >
                <Text style={[s.chipText, i === selected && { color: '#fff' }]}>
                  Page: {p.pageNumber}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={s.legend}>
            <Text style={{ color: colors.tickGreen, fontWeight: 'bold' }}>✔</Text>
            <Text style={s.legendText}> Approved   </Text>
            <Text style={{ color: colors.tickRed, fontWeight: 'bold' }}>✔</Text>
            <Text style={s.legendText}> Pending / Rejected</Text>
          </View>

          <PassbookSheet page={page} branch={data.account.branch} />
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { padding: 15, width: '100%', maxWidth: 480, alignSelf: 'center' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.passbook,
    marginRight: 8,
  },
  chipActive: { backgroundColor: colors.passbook },
  chipText: { color: colors.passbook, fontSize: 12, fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', marginBottom: 10 },
  legendText: { color: '#333', fontSize: 12 },
});
