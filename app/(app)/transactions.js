import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Message, Title } from '../../components/ui';
import { useDashboard } from '../../lib/dashboard';
import { money } from '../../lib/format';
import { colors } from '../../lib/theme';

// Change this to where you uploaded get_initial_deposits.php
const INITIAL_DEPOSIT_URL = 'https://zealand.net.ng/onlinebanking/api/get_initial_deposits.php'
const num = (v) => Number(v) || 0;
const initialOf = (row) => num(row.initialDeposit);
// Available for one page = deposit - initial deposit - withdraw
// (initial deposit is already 0 for Project Plan Account pages)
const availableOf = (row) => num(row.totalDeposit) - initialOf(row) - num(row.totalWithdraw);

export default function Transactions() {
  const { data, loading, refresh } = useDashboard();
  const [accountMap, setAccountMap] = useState({}); // { pageNumber: {initialDeposit, interest, targetAmount, isProjectPlan} }
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const res = await fetch(INITIAL_DEPOSIT_URL);
      const json = await res.json();
      if (json?.success) {
        const map = {};
        json.data.forEach((r) => {
          map[String(r.pageNumber)] = {
            initialDeposit: num(r.initialDeposit),
            interest: num(r.interest),
            targetAmount: num(r.targetAmount),
            duration: num(r.duration),
            isProjectPlan: !!r.isProjectPlan,
          };
        });
        setAccountMap(map);
      }
    } catch (e) {
      // if it fails, initial deposit shows as 0
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const onRefresh = () => {
    refresh();
    loadAccounts();
  };

  // Attach each page's Accounts info to its summary row
  const summary = useMemo(
    () =>
      (data?.withdrawSummary ?? []).map((row) => {
        const acc = accountMap[String(row.pageNumber)] ?? {};
        return {
          ...row,
          initialDeposit: acc.initialDeposit ?? 0,
          interest: acc.interest ?? 0,
          targetAmount: acc.targetAmount ?? 0,
          duration: acc.duration ?? 0,
          isProjectPlan: acc.isProjectPlan ?? false,
        };
      }),
    [data, accountMap]
  );

  // Only pages that still have money in them (available > 0) count in the Account Summary.
  const activePages = useMemo(() => summary.filter((row) => availableOf(row) > 0), [summary]);

  const totals = useMemo(() => {
    const totalDeposit = activePages.reduce((sum, row) => sum + num(row.totalDeposit), 0);
    const totalInitial = activePages.reduce((sum, row) => sum + initialOf(row), 0);
    const totalWithdraw = activePages.reduce((sum, row) => sum + num(row.totalWithdraw), 0);
    const available = activePages.reduce((sum, row) => sum + availableOf(row), 0);
    return { totalDeposit, totalInitial, totalWithdraw, available };
  }, [activePages]);

  const isLoading = loading || loadingAccounts;

  return (
    <ScrollView
      contentContainerStyle={s.scroll}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} />}
    >
      {summary.length > 0 && (
        <Card>
          <Title>Account Summary</Title>
          <Text style={s.note}>
            Pages with money left: {activePages.length} of {summary.length}
          </Text>

          <View style={s.panel}>
            <Text style={s.label}>Total Deposit (pages with balance):</Text>
            <Text style={[s.bold, { color: 'green' }]}>₦{money(totals.totalDeposit)}</Text>

            <Text style={s.label}>Less Initial Deposit (pages with balance):</Text>
            <Text style={[s.bold, { color: 'red' }]}>- ₦{money(totals.totalInitial)}</Text>

            <Text style={s.label}>Less Total Withdraw (pages with balance):</Text>
            <Text style={[s.bold, { color: 'red' }]}>- ₦{money(totals.totalWithdraw)}</Text>

            <Text style={s.label}>Available Balance (pages with balance):</Text>
            <Text style={[s.balance, { color: totals.available < 0 ? 'red' : 'green' }]}>
              ₦{money(totals.available)}
            </Text>
          </View>
        </Card>
      )}

      <Card>
        <Title>Transaction History Summary</Title>

        {summary.length ? (
          summary.map((row) => (
            <View key={row.pageNumber} style={s.panel}>
              <Text style={s.bold}>PageNumber ➜ {row.pageNumber}</Text>

              <Text style={s.label}>Deposit:</Text>
              <Text style={[s.bold, { color: 'green' }]}>₦{money(row.totalDeposit)}</Text>

              <Text style={s.label}>Initial Deposit:</Text>
              <Text style={[s.bold, { color: 'red' }]}>₦{money(initialOf(row))}</Text>

              {row.isProjectPlan && (
                <>
                  <Text style={s.label}>Interest:</Text>
                  <Text style={[s.bold, { color: 'green' }]}>₦{money(row.interest)}</Text>

                  <Text style={s.label}>Target Amount:</Text>
                  <Text style={s.bold}>₦{money(row.targetAmount)}</Text>
                </>
              )}

              <Text style={s.label}>Withdraw:</Text>
              <Text style={[s.bold, { color: 'red' }]}>₦{money(row.totalWithdraw)}</Text>

              <Text style={s.label}>Available:</Text>
              <Text style={[s.bold, { color: availableOf(row) < 0 ? 'red' : 'green' }]}>
                ₦{money(availableOf(row))}
              </Text>

              <Text style={s.label}>Status:</Text>
              {row.totalWithdraw > 0 ? (
                <Text style={[s.bold, { color: 'red' }]}>Withdrawn</Text>
              ) : (
                <Text style={[s.bold, { color: 'green' }]}>Active</Text>
              )}
            </View>
          ))
        ) : (
          <Message>{isLoading ? 'Loading…' : 'No Transaction History Found'}</Message>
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
  note: { textAlign: 'center', color: colors.text, fontSize: 12, marginBottom: 10 },
  balance: { fontWeight: 'bold', fontSize: 20, marginTop: 2 },
});