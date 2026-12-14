import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ChangeCodeModal,
  InactivityModal,
  InitialDepositModal,
  PageWithdrawModal,
  ReceiptModal,
  WithdrawSummaryModal,
} from '../../components/modals';
import { Button, Card, Field, Message, Title } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useDashboard } from '../../lib/dashboard';
import { money } from '../../lib/format';
import { confirmAction, notify } from '../../lib/notify';
import { colors } from '../../lib/theme';

export default function Dashboard() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { data, loading, error: loadError, load, refresh } = useDashboard();

  // payment form
  const [amount, setAmount] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  // history search
  const [dateText, setDateText] = useState('');
  const [dateError, setDateError] = useState('');

  // modals
  const [codeOpen, setCodeOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [pageWithdraw, setPageWithdraw] = useState(null); // { pageNumber, balance }
  const [receiptTx, setReceiptTx] = useState(null);       // transaction id
  const [initialDismissed, setInitialDismissed] = useState(false);
  const [withdrawingAll, setWithdrawingAll] = useState(false);
  const [inactiveDismissed, setInactiveDismissed] = useState(false);

  useEffect(() => {
    if (data?.searchDate) setDateText(data.searchDate);
  }, [data?.searchDate]);

  const account = data?.account;
  const plan = data?.projectPlan;
  // The receipt modal goes first; the initial-deposit prompt follows it.
 // const showInitial = !!data?.needsInitialDeposit && !initialDismissed && !receiptTx;
    // A page is complete once all 31 days of the newest passbook page are filled.
  const currentPage = data?.passbook?.[0]; // newest page comes first
  const pageComplete =
    !!currentPage &&
    new Set((currentPage.entries || []).map((e) => Number(e.day))).size >= 31;

  // The receipt modal goes first; the initial-deposit prompt follows it.
  const showInitial =
    (!!data?.needsInitialDeposit || pageComplete) && !initialDismissed && !receiptTx;

  // No transaction for 3+ days: popup once per visit, then a banner stays on the page.
  const inactivity = data?.inactivity;
  const inactive = !!inactivity?.show;
  const showInactive = inactive && !inactiveDismissed && !showInitial && !receiptTx;

  const submitPayment = async () => {
    setPayError('');
    setPaying(true);
    try {
      const r = await api.submitPayment(amount.trim());
      setAmount('');
      setInitialDismissed(false);
      notify('Done', r.message);
      setReceiptTx(r.transactionId);
      refresh();
    } catch (e) {
      setPayError(e.message);
    } finally {
      setPaying(false);
    }
  };

  const searchDate = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
      setDateError('Use the format YYYY-MM-DD');
      return;
    }
    setDateError('');
    load(dateText).catch(() => {});
  };

  const withdrawAll = async () => {
    const ok = await confirmAction(
      'Withdraw all?',
      `This withdraws your full project balance of ₦${money(plan.total)}. It can only be done once.`
    );
    if (!ok) return;
    setWithdrawingAll(true);
    try {
      const r = await api.withdrawAll();
      notify('Done', r.message);
      refresh();
    } catch (e) {
      notify('Withdrawal failed', e.message);
    } finally {
      setWithdrawingAll(false);
    }
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
      >
        {inactive && inactiveDismissed && (
          <View style={s.inactiveBanner}>
            <Text style={s.inactiveText}>
              ⏰ No transaction for {inactivity.days} days (last: {inactivity.lastTransactionDate})
            </Text>
          </View>
        )}

        {/* ============ PAYMENT UPLOAD ============ */}
        <Card>
          <Title>Payment Upload</Title>

          <View style={s.info}>
            <Image source={require('../../assets/zealand.png')} style={s.smallLogo} resizeMode="contain" />
            <Text style={s.infoText}>
              <Text style={{ fontWeight: 'bold' }}>Account No: </Text>
              {account?.accountNo ?? ''}
            </Text>
          </View>

          <Message>{loadError}</Message>
          <Message>{payError}</Message>

          <Field
            keyboardType="decimal-pad"
            placeholder="Enter Amount Paid"
            value={amount}
            onChangeText={setAmount}
          />

          <View style={s.row}>
            <Button
              title="Submit Payment"
              onPress={submitPayment}
              loading={paying}
              disabled={!amount.trim()}
              style={{ flex: 45 }}
            />
            <Button
              title="Withdraw"
              color={colors.orange}
              onPress={() => setWithdrawOpen(true)}
              style={{ flex: 30 }}
            />
            <Button title="Logout" color="red" onPress={signOut} style={{ flex: 25 }} />
          </View>

          <Button
            title="📖 View Passbook"
            color={colors.passbook}
            onPress={() => router.navigate('/passbook')}
            style={{ marginTop: 10 }}
          />
        </Card>

        {/* ============ PAYMENT HISTORY ============ */}
        <Card>
          <Title>Payment History</Title>

          <Field
            placeholder="YYYY-MM-DD"
            value={dateText}
            onChangeText={setDateText}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <Message>{dateError}</Message>

          <View style={s.row}>
            <Button title="Search Date" color={colors.green} onPress={searchDate} style={{ flex: 45 }} />
            <Button title="Change Code" color={colors.orange} onPress={() => setCodeOpen(true)} style={{ flex: 55 }} />
          </View>

          <View style={{ height: 16 }} />

          {data?.history?.length ? (
            data.history.map((row) => (
              <View key={row.id} style={s.historyCard}>
                <Text style={s.historyTitle}>{row.amount}</Text>
                <Item label="Date" value={row.date} />
                <Item label="Type" value={row.type} />
                <Item label="Page No" value={row.pageNumber} />
                <Item label="Branch" value={row.branch} />

                {row.receiptType === 'image' && (
                  <Image source={{ uri: row.receiptUrl }} style={s.receiptImg} resizeMode="cover" />
                )}
                {row.receiptType === 'pdf' && (
                  <View style={s.pdfBox}>
                    <Text style={{ color: colors.text }}>📄 PDF Receipt</Text>
                    <Button
                      title="View PDF"
                      color="#d32f2f"
                      onPress={() => Linking.openURL(row.receiptUrl)}
                      style={{ marginTop: 10, paddingHorizontal: 15 }}
                    />
                  </View>
                )}
              </View>
            ))
          ) : (
            <Message>{loading ? 'Loading…' : 'No payment history found'}</Message>
          )}
        </Card>

        {/* ============ TARGET ACCOUNT: WITHDRAW ALL ============ */}
        {plan && (
          <View style={s.target}>
            <Text style={s.targetLabel}>Total Project Balance</Text>
            <Text style={s.targetAmount}>₦{money(plan.total)}</Text>
            <Button
              title="Withdraw All Now"
              color="#000"
              onPress={withdrawAll}
              loading={withdrawingAll}
              disabled={plan.withdrawn}
              style={{ marginTop: 10 }}
              textStyle={{ fontWeight: 'bold' }}
            />
            {plan.withdrawn && <Text style={s.targetNote}>Project plan already withdrawn</Text>}
          </View>
        )}
      </ScrollView>

      {/* ============ MODALS ============ */}
      <ChangeCodeModal visible={codeOpen} onClose={() => setCodeOpen(false)} />

      <WithdrawSummaryModal
        visible={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        summary={data?.withdrawSummary}
        locked={!!plan?.withdrawn}
        onPick={(pageNumber, balance) => {
          setWithdrawOpen(false);
          setPageWithdraw({ pageNumber, balance });
        }}
      />

      <PageWithdrawModal
        page={pageWithdraw}
        onClose={() => setPageWithdraw(null)}
        onDone={() => {
          setPageWithdraw(null);
          refresh();
        }}
      />

      <ReceiptModal
        transactionId={receiptTx}
        onClose={() => setReceiptTx(null)}
        onDone={() => {
          setReceiptTx(null);
          refresh();
        }}
      />

      <InactivityModal
        visible={showInactive}
        info={inactivity}
        onClose={() => setInactiveDismissed(true)}
      />

      <InitialDepositModal
        visible={showInitial}
        onClose={() => setInitialDismissed(true)}
        onDone={() => refresh()}
      />
    </>
  );
}

function Item({ label, value }) {
  return (
    <Text style={s.historyItem}>
      <Text style={{ fontWeight: 'bold' }}>{label}: </Text>
      {value}
    </Text>
  );
}

const s = StyleSheet.create({
  scroll: { padding: 15, width: '100%', maxWidth: 400, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  info: {
    backgroundColor: colors.info,
    padding: 10,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
  },
  smallLogo: { width: 70, height: 50, marginBottom: 8 },
  infoText: { color: colors.text, fontSize: 13 },
  historyCard: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  historyTitle: { color: colors.primary, fontWeight: 'bold', fontSize: 13, marginBottom: 10 },
  historyItem: { marginBottom: 5, fontSize: 14, color: colors.text },
  receiptImg: { width: '100%', height: 320, marginTop: 10, borderRadius: 30 },
  pdfBox: {
    marginTop: 10,
    backgroundColor: colors.info,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  target: {
    backgroundColor: '#6a1b9a',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: 'stretch',
  },
  inactiveBanner: {
    backgroundColor: '#fff3cd',
    borderColor: '#ffe08a',
    borderWidth: 1,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  inactiveText: { color: '#7a5b00', textAlign: 'center', fontSize: 13, fontWeight: '600' },
  targetLabel: { color: '#fff', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  targetAmount: { color: '#fff', textAlign: 'center', fontSize: 22, fontWeight: 'bold', marginTop: 6 },
  targetNote: { color: '#fff', textAlign: 'center', marginTop: 8, fontSize: 12 },
});
