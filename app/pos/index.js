import { useEffect, useState } from 'react';

import {
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useRouter } from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { api, setAuthToken } from '../../lib/api';

import { colors } from '../../lib/theme';

import {
  AppModal,
  Button,
  Card,
  Field,
  Message
} from '../../components/ui';

/* =====================================================
   1. LOCAL DATE FUNCTION
===================================================== */

function localDateOffset(days = 0) {
  const d = new Date();

  d.setDate(d.getDate() + days);

  const year = d.getFullYear();

  const month = String(d.getMonth() + 1).padStart(2, '0');

  const day = String(d.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/* =====================================================
   2. POS DASHBOARD COMPONENT
===================================================== */

export default function PosDashboard() {

  const router = useRouter();

  /* =====================================================
     3. DASHBOARD STATES
  ===================================================== */

  const [agent, setAgent] = useState(null);

  const [summary, setSummary] = useState(null);

  const [open, setOpen] = useState(false);

  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  /* =====================================================
     4. TAB AND CUSTOMER STATES
  ===================================================== */

  const [tab, setTab] = useState('deposit');

  const [account, setAccount] = useState('');

  const [page, setPage] = useState('');

  const [amount, setAmount] = useState('');

  const [customer, setCustomer] = useState(null);

  const [message, setMessage] = useState('');

  const [error, setError] = useState('');

  const [busy, setBusy] = useState(false);

  const [pinModal, setPinModal] = useState(false);

  const [withdrawPin, setWithdrawPin] = useState('');

  /* PASSBOOK POPUP STATES */

  const [passbookModal, setPassbookModal] = useState(false);

  const [passbookData, setPassbookData] = useState(null);

  const [passbookBusy, setPassbookBusy] = useState(false);

  const [passbookHighlight, setPassbookHighlight] = useState(null);

  const [searchPage, setSearchPage] = useState('');

  /* AUTO PAGE NUMBER STATES (deposit tab) */

  const [pageInfo, setPageInfo] = useState(null);

  const [pageBusy, setPageBusy] = useState(false);

  const [pageTick, setPageTick] = useState(0);

  /* =====================================================
     5. WRONG TRANSACTION REQUEST STATES
  ===================================================== */

  const [requestAmount, setRequestAmount] = useState('');

  const [requestPage, setRequestPage] = useState('');

  const [requestDate, setRequestDate] = useState(date);

  /* =====================================================
     6. TRANSACTION HISTORY STATES
  ===================================================== */

  const [historyFrom, setHistoryFrom] = useState(
    () => localDateOffset(-30)
  );

  const [historyTo, setHistoryTo] = useState(
    () => localDateOffset(0)
  );

  const [historyType, setHistoryType] = useState('all');

  const [historyRows, setHistoryRows] = useState([]);

  const [historySearched, setHistorySearched] = useState(false);

  const [historyBusy, setHistoryBusy] = useState(false);

  /* =====================================================
     7. LOAD POS DASHBOARD
  ===================================================== */

  const load = async () => {

    try {

      const t = await AsyncStorage.getItem('pos_token');

      if (!t) {
        throw Error('Please login again.');
      }

      setAuthToken(t);

      const a = JSON.parse(
        (await AsyncStorage.getItem('pos_agent')) || '{}'
      );

      setAgent(a);

      const d = await api.posDashboard();

      setSummary(d.summary);

      setOpen(!!d.operating?.withdrawalOpen);

      setDate(d.operating?.date || date);

      setHistoryTo(
        d.operating?.date || localDateOffset(0)
      );

    } catch (e) {

      setError(e.message);

      if (e.status === 401) {

        await AsyncStorage.removeItem('pos_token');

        router.replace('/pos-login');

      }

    }

  };

  /* =====================================================
     8. LOAD DASHBOARD WHEN SCREEN OPENS
  ===================================================== */

  useEffect(() => {

    load();

  }, []);

  /* =====================================================
     8b. AUTO PICK CURRENT PAGE FROM ACCOUNT NUMBER
  ===================================================== */

  useEffect(() => {

    if (tab !== 'deposit') return;

    const acc = account.trim();

    if (!acc) {
      setPageInfo(null);
      setPage('');
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {

      setPageBusy(true);

      try {

        // Expected: { pageNumber, newPage, previousPage, pageTotal, pageLimit }
        const r = await api.posAccountPage(acc);

        if (cancelled) return;

        setPage(String(r.pageNumber));

        setPageInfo(r);

        setError('');

      } catch (e) {

        if (cancelled) return;

        setPage('');

        setPageInfo(null);

        setError(e.message);

      } finally {

        if (!cancelled) setPageBusy(false);

      }

    }, 600);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };

  }, [account, tab, pageTick]);

  /* =====================================================
     9. FIND CUSTOMER
  ===================================================== */

  const lookup = async () => {

    setError('');

    setMessage('');

    setCustomer(null);

    try {

      const r = await api.posCustomer(page);

      setCustomer(r);

    } catch (e) {

      setError(e.message);

    }

  };

  /* =====================================================
     10. POST CUSTOMER DEPOSIT
  ===================================================== */

  const showPassbook = async (pageNumber, highlight = null) => {

    setPassbookHighlight(highlight);

    setPassbookData(null);

    setPassbookBusy(true);

    setPassbookModal(true);

    try {

      // Expected: { customerName, branch, passbook: { pageNumber, ...entries } }
      const r = await api.posPassbook(pageNumber);

      setPassbookData(r);

    } catch (e) {

      setPassbookData({ error: e.message });

    } finally {

      setPassbookBusy(false);

    }

  };

  const passbookCount = p => {

    const list = p?.entries || p?.rows || p?.transactions || [];

    return Array.isArray(list) ? list.length : 0;

  };

  const postDeposit = async () => {

    setBusy(true);

    setError('');

    setMessage('');

    try {

      const r = await api.posDeposit(
        account,
        page,
        amount,
        date
      );

      setMessage(
        `${r.message} Customer: ${r.customerName}. POS commission: ₦${Number(r.commission).toLocaleString()}.`
      );

      setAmount('');

      load();

      showPassbook(r.pageNumber || page, {
        from: Number(r.firstDayNo),
        to: Number(r.lastDayNo),
        entries: Number(r.numberOfPassbookEntries),
        amount: Number(r.amount),
        each: Number(r.initialDeposit),
      });

      setPageTick(t => t + 1);

    } catch (e) {

      setError(e.message);

    } finally {

      setBusy(false);

    }

  };

  /* =====================================================
     11. OPEN WITHDRAWAL PIN MODAL
  ===================================================== */

  const openWithdrawPin = () => {

    setError('');

    setMessage('');

    if (!customer || !amount || Number(amount) <= 0) {

      setError(
        'Find a customer and enter a valid withdrawal amount.'
      );

      return;

    }

    setWithdrawPin('');

    setPinModal(true);

  };

  /* =====================================================
     12. PROCESS CUSTOMER WITHDRAWAL
  ===================================================== */

  const withdraw = async () => {

    if (!withdrawPin.trim()) {

      setError(
        'Enter the customer PIN/password to continue.'
      );

      return;

    }

    setBusy(true);

    setError('');

    setMessage('');

    try {

      const r = await api.posWithdraw(
        page,
        amount,
        withdrawPin
      );

      setPinModal(false);

      setWithdrawPin('');

      setMessage(
        `${r.message} Customer: ${r.customerName}. Available after withdrawal: ₦${Number(r.availableBalance).toLocaleString()}.`
      );

      setAmount('');

      lookup();

      load();

      showPassbook(page);

    } catch (e) {

      setError(e.message);

    } finally {

      setBusy(false);

    }

  };

  /* =====================================================
     13. SEARCH PREVIOUS TRANSACTION HISTORY
  ===================================================== */

  const searchHistory = async () => {

    setHistoryBusy(true);

    setError('');

    setMessage('');

    setHistorySearched(false);

    try {

      const r = await api.posHistory({
        from: historyFrom,
        to: historyTo,
        type: historyType,
      });

      setHistoryRows(
        Array.isArray(r.transactions)
          ? r.transactions
          : []
      );

      setHistorySearched(true);

    } catch (e) {

      setError(e.message);

    } finally {

      setHistoryBusy(false);

    }

  };

  /* =====================================================
     14. SUBMIT WRONG TRANSACTION DELETION REQUEST
  ===================================================== */

  const sendRequest = async () => {

    setBusy(true);

    setError('');

    setMessage('');

    try {

      const r = await api.posDeleteRequest(
        requestAmount,
        requestPage,
        requestDate
      );

      setMessage(r.message);

      setRequestAmount('');

    } catch (e) {

      setError(e.message);

    } finally {

      setBusy(false);

    }

  };

  /* =====================================================
     15. LOGOUT POS AGENT
  ===================================================== */

  const logout = async () => {

    try {

      await api.posLogout();

    } catch {

    }

    setAuthToken(null);

    await AsyncStorage.removeItem('pos_token');

    await AsyncStorage.removeItem('pos_agent');

    router.replace('/pos-login');

  };

  /* =====================================================
     16. FORMAT MONEY
  ===================================================== */

  const money = n =>
    '₦' +
    Number(n || 0).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  /* =====================================================
     17. DASHBOARD USER INTERFACE
  ===================================================== */

  return (

    <SafeAreaView style={s.safe}>

      <ScrollView
        contentContainerStyle={s.wrap}
        keyboardShouldPersistTaps="handled"
      >

        {/* DASHBOARD SUMMARY */}

        <Card>

          <Text style={s.heading}>
            POS Dashboard
          </Text>

          <Text style={s.sub}>
            {agent?.name || 'POS Agent'} · {agent?.phone || ''}
          </Text>

          <View style={s.stats}>

            <Text style={s.stat}>
              Transactions: {summary?.transactions ?? '—'}
            </Text>

            <Text style={s.stat}>
              Volume: {money(summary?.volume)}
            </Text>

            <Text style={s.stat}>
              Commission: {money(summary?.commission)}
            </Text>

          </View>

          <Text
            style={[
              s.window,
              {
                color: open ? '#08783f' : '#b42318',
              },
            ]}
          >
            Withdrawal window: {open ? 'OPEN' : 'CLOSED'} ·
            8:00 AM – 3:00 PM (Nigeria time)
          </Text>

          <Text style={s.sub}>
            Today: {date}
          </Text>

        </Card>

        {/* DASHBOARD TABS */}

        <View style={s.tabs}>

          <Button
            title="Deposit"
            onPress={() => {
              setTab('deposit');
              setError('');
              setMessage('');
            }}
            color={tab === 'deposit' ? '#08783f' : '#65756b'}
            style={s.tab}
          />

          <Button
            title="Withdraw"
            onPress={() => {
              setTab('withdraw');
              setError('');
              setMessage('');
            }}
            color={tab === 'withdraw' ? '#08783f' : '#65756b'}
            style={s.tab}
          />

          <Button
            title="History"
            onPress={() => {
              setTab('history');
              setError('');
              setMessage('');
            }}
            color={tab === 'history' ? '#08783f' : '#65756b'}
            style={s.tab}
          />

          <Button
            title="Passbook"
            onPress={() => {
              setTab('passbook');
              setError('');
              setMessage('');
            }}
            color={tab === 'passbook' ? '#08783f' : '#65756b'}
            style={s.tab}
          />

          <Button
            title="Wrong Transaction"
            onPress={() => {
              setTab('request');
              setError('');
              setMessage('');
            }}
            color={tab === 'request' ? '#08783f' : '#65756b'}
            style={s.tab}
          />

        </View>

        {/* MAIN CONTENT CARD */}

        <Card>

          <Message>
            {error}
          </Message>

          <Message type="success">
            {message}
          </Message>

          {/* =====================================================
              18. DEPOSIT TAB
          ===================================================== */}

          {tab === 'deposit' && (

            <>

              <Text style={s.heading}>
                Post Customer Deposit
              </Text>

              <Text style={s.label}>
                Account Number
              </Text>

              <Field
                placeholder="Account Number"
                value={account}
                onChangeText={setAccount}
              />

              <Text style={s.label}>
                Page Number (auto)
              </Text>

              <Field
                placeholder={pageBusy ? 'Finding page…' : 'Page Number'}
                value={page}
                editable={false}
              />

              {!!pageInfo && (

                <Text
                  style={[
                    s.hint,
                    pageInfo.newPage && { color: '#b45309', fontWeight: '600' },
                  ]}
                >
                  {pageInfo.newPage
                    ? `Page ${pageInfo.previousPage} is full (${money(pageInfo.pageTotal)} of ${money(pageInfo.pageLimit)}). New Page ${pageInfo.pageNumber} endorsed.`
                    : `Current page ${pageInfo.pageNumber}: ${money(pageInfo.pageTotal)} of ${money(pageInfo.pageLimit)} filled.`}
                </Text>

              )}

              <Text style={s.label}>
                Deposit Amount (₦)
              </Text>

              <Field
                placeholder="Amount"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={s.label}>
                Date (YYYY-MM-DD)
              </Text>

              <Field
                value={date}
                onChangeText={setDate}
              />

              <Text style={s.hint}>
                POS commission: ₦1,000–₦4,999 = ₦80;
                ₦5,000–₦9,999 = ₦160;
                ₦10,000–₦14,999 = ₦240, and so on.
                Below ₦1,000 = ₦0.
                Commission is paid once per Page Number per date.
              </Text>

              <Button
                title="Post Deposit"
                onPress={postDeposit}
                loading={busy}
                disabled={!account || !page || !amount || !date}
              />

            </>

          )}

          {/* =====================================================
              19. WITHDRAWAL TAB
          ===================================================== */}

          {tab === 'withdraw' && (

            <>

              <Text style={s.heading}>
                Customer Withdrawal
              </Text>

              <Text style={s.label}>
                Page Number
              </Text>

              <Field
                placeholder="Enter Page Number"
                value={page}
                onChangeText={v => {
                  setPage(v);
                  setCustomer(null);
                }}
              />

              <Button
                title="Find Customer & Balance"
                color="#2456a6"
                onPress={lookup}
                disabled={!page}
              />

              {/* CUSTOMER DETAILS */}

              {customer && (

                <View style={s.customer}>

                  <Text style={s.info}>
                    Customer: {customer.customerName}
                  </Text>

                  <Text style={s.info}>
                    Account: {customer.accountNumber}
                  </Text>

                  <Text style={s.info}>
                    Initial Deposit: {money(customer.initialDeposit)}
                  </Text>

                  <Text style={s.info}>
                    Total Deposits: {money(customer.totalDeposits)}
                  </Text>

                  <Text style={s.info}>
                    Previous Withdrawals: {money(customer.totalWithdrawals)}
                  </Text>

                  <Text style={s.balance}>
                    Available Balance: {money(customer.availableBalance)}
                  </Text>

                </View>

              )}

              <Text style={s.label}>
                Withdrawal Amount (₦)
              </Text>

              <Field
                placeholder="Amount"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={s.hint}>
                Transaction date is automatically set to today ({date}).
                Withdrawals are available from 8:00 AM to 3:00 PM only.
              </Text>

              <Button
                title="Record Withdrawal"
                onPress={openWithdrawPin}
                disabled={!customer || !amount || !open}
              />

              {!open && (

                <Text style={s.closed}>
                  Withdrawal is closed now. Please return during the operating hours.
                </Text>

              )}

            </>

          )}

          {/* =====================================================
              20. TRANSACTION HISTORY TAB
          ===================================================== */}

          {tab === 'history' && (

            <>

              <Text style={s.heading}>
                Previous Transaction History
              </Text>

              <Text style={s.label}>
                From Date (YYYY-MM-DD)
              </Text>

              <Field
                placeholder="YYYY-MM-DD"
                value={historyFrom}
                onChangeText={setHistoryFrom}
              />

              <Text style={s.label}>
                To Date (YYYY-MM-DD)
              </Text>

              <Field
                placeholder="YYYY-MM-DD"
                value={historyTo}
                onChangeText={setHistoryTo}
              />

              <Text style={s.label}>
                Transaction Type
              </Text>

              <View style={s.tabs}>

                <Button
                  title="All"
                  color={historyType === 'all' ? '#08783f' : '#65756b'}
                  style={s.tab}
                  onPress={() => setHistoryType('all')}
                />

                <Button
                  title="Deposits"
                  color={historyType === 'deposit' ? '#08783f' : '#65756b'}
                  style={s.tab}
                  onPress={() => setHistoryType('deposit')}
                />

                <Button
                  title="Withdrawals"
                  color={historyType === 'withdrawal' ? '#08783f' : '#65756b'}
                  style={s.tab}
                  onPress={() => setHistoryType('withdrawal')}
                />

              </View>

              <Button
                title="Search History"
                onPress={searchHistory}
                loading={historyBusy}
                disabled={!historyFrom || !historyTo}
              />

              {/* HISTORY RESULTS */}

              {historySearched && (

                <>

                  <Text style={s.historyCount}>
                    Found {historyRows.length} transaction(s).
                    Showing up to 500.
                  </Text>

                  {historyRows.length === 0 ? (

                    <Text style={s.hint}>
                      No transactions found for the selected dates and type.
                    </Text>

                  ) : (

                    historyRows.map((item, index) => (

                      <View
                        key={String(item.id || index)}
                        style={s.historyItem}
                      >

                        <Text style={s.historyTitle}>
                          {item.transaction_type} · {money(item.amount)}
                        </Text>

                        <Text style={s.info}>
                          Date: {String(item.transaction_date || '').slice(0, 10)}
                        </Text>

                        <Text style={s.info}>
                          Customer: {item.customer_name || 'Not available'}
                        </Text>

                        <Text style={s.info}>
                          Account: {item.account_number} · Page: {item.page_number}
                        </Text>

                        <Text style={s.info}>
                          Transaction ID: {item.id}
                        </Text>

                      </View>

                    ))

                  )}

                </>

              )}

            </>

          )}

          {/* =====================================================
              21. WRONG TRANSACTION REQUEST TAB
          ===================================================== */}

          {tab === 'passbook' && (

            <>

              <Text style={s.heading}>
                Search Customer Passbook
              </Text>

              <Text style={s.label}>
                Page Number
              </Text>

              <Field
                placeholder="Enter Page Number"
                value={searchPage}
                onChangeText={setSearchPage}
              />

              <Button
                title="Search Passbook"
                onPress={() => showPassbook(searchPage.trim())}
                disabled={!searchPage.trim()}
              />

            </>

          )}

          {tab === 'request' && (

            <>

              <Text style={s.heading}>
                Request Wrong Transaction Deletion
              </Text>

              <Text style={s.label}>
                Amount (₦)
              </Text>

              <Field
                placeholder="Wrong transaction amount"
                keyboardType="decimal-pad"
                value={requestAmount}
                onChangeText={setRequestAmount}
              />

              <Text style={s.label}>
                Page Number
              </Text>

              <Field
                placeholder="Page Number"
                value={requestPage}
                onChangeText={setRequestPage}
              />

              <Text style={s.label}>
                Transaction Date (YYYY-MM-DD)
              </Text>

              <Field
                placeholder="YYYY-MM-DD"
                value={requestDate}
                onChangeText={setRequestDate}
              />

              <Text style={s.hint}>
                This submits a request for administrator review.
                The transaction is not deleted automatically.
              </Text>

              <Button
                title="Submit Delete Request"
                onPress={sendRequest}
                loading={busy}
                disabled={!requestAmount || !requestPage || !requestDate}
              />

            </>

          )}

        </Card>

        {/* REFRESH DASHBOARD */}

        <Button
          title="Refresh Dashboard"
          color="#52616b"
          onPress={load}
        />

        {/* LOGOUT */}

        <Button
          title="Logout"
          color="#b42318"
          onPress={logout}
          style={{ marginTop: 8 }}
        />

      </ScrollView>

      {/* =====================================================
          22. CUSTOMER PIN VERIFICATION MODAL
      ===================================================== */}

      <AppModal
        visible={pinModal}
        title="Customer PIN Verification"
        onClose={() => {
          if (!busy) {
            setPinModal(false);
            setWithdrawPin('');
          }
        }}
      >

        <Text style={s.hint}>
          Enter the customer's account PIN/password to authorize this withdrawal.
        </Text>

        <Message>
          {error}
        </Message>

        <Field
          placeholder="Customer PIN / Password"
          value={withdrawPin}
          onChangeText={setWithdrawPin}
          secureTextEntry
          keyboardType="default"
          returnKeyType="done"
        />

        <Button
          title="Verify PIN & Withdraw"
          onPress={withdraw}
          loading={busy}
          disabled={!withdrawPin.trim()}
        />

      </AppModal>

      {/* =====================================================
          CUSTOMER PASSBOOK POPUP (after deposit / withdrawal)
      ===================================================== */}

      <AppModal
        visible={passbookModal}
        title="Customer Passbook"
        onClose={() => setPassbookModal(false)}
      >

        {passbookBusy && (
          <Text style={s.hint}>Loading passbook…</Text>
        )}

        {!!passbookData?.error && (
          <Message>{passbookData.error}</Message>
        )}

        {!!passbookData?.passbook && (() => {

          const pb = passbookData.passbook;

          const byDay = {};

          (pb.entries || []).forEach(e => {
            byDay[e.dayNo] = e;
          });

          const hl = passbookHighlight;

          return (

            <ScrollView style={{ maxHeight: 460 }}>

              <Text style={s.info}>
                Customer: {passbookData.customerName || 'Not available'}
              </Text>

              <Text style={s.passbookCount}>
                Page {pb.pageNumber} · {passbookCount(pb)} of 31 entries ticked
              </Text>

              {!!hl && hl.entries > 0 && (

                <Text style={s.hint}>
                  This posting ticked {hl.entries} entr{hl.entries === 1 ? 'y' : 'ies'}
                  {' '}(Day {hl.from}{hl.to > hl.from ? ` – ${hl.to}` : ''}):
                  {' '}{money(hl.amount)} ÷ {money(hl.each)} = {hl.entries}.
                </Text>

              )}

              <View style={s.grid}>

                {Array.from({ length: 31 }, (_, i) => i + 1).map(day => {

                  const e = byDay[day];

                  const isNew = !!hl && day >= hl.from && day <= hl.to;

                  return (

                    <View
                      key={day}
                      style={[s.cell, isNew && s.cellNew]}
                    >

                      <Text style={s.cellDay}>{day}</Text>

                      <Text
                        style={[
                          s.tick,
                          { color: e ? (e.approved ? '#08783f' : '#b42318') : '#cbd5d0' },
                        ]}
                      >
                        {e ? '✔' : '·'}
                      </Text>

                    </View>

                  );

                })}

              </View>

              <Text style={s.hint}>
                Green ✔ = approved · Red ✔ = pending / rejected
              </Text>

            </ScrollView>

          );

        })()}

        <Button
          title="Close"
          color="#52616b"
          onPress={() => setPassbookModal(false)}
        />

      </AppModal>

    </SafeAreaView>

  );

}

/* =====================================================
   23. DASHBOARD STYLES
===================================================== */

const s = StyleSheet.create({

  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  wrap: {
    padding: 14,
    paddingBottom: 30,
  },

  heading: {
    fontSize: 19,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },

  sub: {
    color: '#63756a',
    fontSize: 12,
    marginBottom: 8,
  },

  stats: {
    gap: 5,
    marginVertical: 8,
  },

  stat: {
    fontSize: 13,
    color: colors.text,
  },

  window: {
    fontWeight: 'bold',
    marginTop: 8,
  },

  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 10,
  },

  tab: {
    flexGrow: 1,
    paddingHorizontal: 5,
  },

  historyCount: {
    fontSize: 12,
    color: '#63756a',
    marginVertical: 10,
  },

  historyItem: {
    padding: 12,
    backgroundColor: '#eef6f0',
    borderRadius: 8,
    marginBottom: 9,
    gap: 4,
  },

  historyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#08783f',
    marginBottom: 3,
  },

  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 5,
  },

  hint: {
    fontSize: 12,
    color: '#63756a',
    lineHeight: 18,
    marginBottom: 12,
  },

  customer: {
    padding: 12,
    backgroundColor: '#eef6f0',
    borderRadius: 8,
    marginVertical: 12,
    gap: 5,
  },

  info: {
    color: colors.text,
    fontSize: 13,
  },

  balance: {
    fontWeight: 'bold',
    color: '#08783f',
    fontSize: 16,
    marginTop: 5,
  },

  closed: {
    color: '#b42318',
    fontWeight: '600',
    marginTop: 8,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 8,
  },

  cell: {
    width: 40,
    height: 46,
    borderWidth: 1,
    borderColor: '#d5e3da',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },

  cellNew: {
    borderColor: '#08783f',
    borderWidth: 2,
    backgroundColor: '#e3f4ea',
  },

  cellDay: {
    fontSize: 10,
    color: '#63756a',
  },

  tick: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  passbookCount: {
    fontWeight: 'bold',
    color: '#08783f',
    fontSize: 15,
    marginVertical: 8,
  },

});