import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../lib/api';
import { money } from '../lib/format';
import { notify } from '../lib/notify';
import { colors } from '../lib/theme';
import { AppModal, Button, Field, Message } from './ui';

/** Shared submit helper: runs fn, shows server errors inline. */
function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      return await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

/* ---------------- Change access code ---------------- */
export function ChangeCodeModal({ visible, onClose }) {
  const [code, setCode] = useState('');
  const { busy, error, setError, run } = useSubmit();

  const close = () => { setCode(''); setError(''); onClose(); };

  const save = () =>
    run(async () => {
      const r = await api.changeCode(code);
      notify('Done', r.message);
      close();
    });

  return (
    <AppModal visible={visible} onClose={close} title="Change Access Code">
      <Message>{error}</Message>
      <Field secureTextEntry placeholder="Change Code" value={code} onChangeText={setCode} />
      <Button title="Save New Code" onPress={save} loading={busy} />
    </AppModal>
  );
}

/* ---------------- Withdrawal summary (pick a page) ---------------- */
export function WithdrawSummaryModal({ visible, onClose, summary, locked, onPick }) {
  return (
    <AppModal visible={visible} onClose={onClose} title="Withdrawal Summary" wide>
      {summary?.length ? (
        summary.map((row) => {
          const left = Math.max(0, row.totalDeposit - row.totalWithdraw);
          return (
            <View key={row.pageNumber} style={s.panel}>
              <Text style={s.line}>
                Click to withdraw ➜{' '}
                <Text style={s.bold}>Page: </Text>
                <Text
                  style={s.link}
                  onPress={() => onPick(row.pageNumber, left.toFixed(2))}
                >
                  {row.pageNumber}
                </Text>
              </Text>

              <Text style={s.label}>Deposit Amount:</Text>
              <Text style={[s.bold, { color: 'green' }]}>₦{money(row.totalDeposit)}</Text>

              <Text style={s.label}>Withdraw Amount:</Text>
              <Text style={[s.bold, { color: 'red' }]}>₦{money(row.totalWithdraw)}</Text>

              <Text style={s.label}>Left Amount:</Text>
              <Text style={[s.bold, { color: colors.primary }]}>₦{money(left)}</Text>

              <Text style={s.label}>Status:</Text>
              {locked ? (
                <Text style={[s.bold, { color: 'red' }]}>Withdrawn (Project Plan Locked)</Text>
              ) : row.totalWithdraw > 0 ? (
                <Text style={[s.bold, { color: 'red' }]}>Withdrawn</Text>
              ) : (
                <Text style={[s.bold, { color: 'green' }]}>Active</Text>
              )}
            </View>
          );
        })
      ) : (
        <Message>No Transaction Found</Message>
      )}
    </AppModal>
  );
}

/* ---------------- Withdraw from one page ---------------- */
export function PageWithdrawModal({ page, onClose, onDone }) {
  const [amount, setAmount] = useState('');
  const [password, setPassword] = useState('');
  const [destination, setDestination] = useState('');
  const { busy, error, setError, run } = useSubmit();

  const reset = () => { setAmount(''); setPassword(''); setDestination(''); setError(''); };
  const close = () => { reset(); onClose(); };

  const submit = () =>
    run(async () => {
      if (!amount.trim()) throw new Error('Enter the amount.');
      if (!password) throw new Error('Enter your password.');
      if (!/^[A-Za-z0-9]{5,30}$/.test(destination.trim())) throw new Error('Enter a valid account number (letters and numbers only, 5 to 30 characters).');
      const r = await api.withdraw(page.pageNumber, amount.trim(), password, destination.trim());
      notify('Done', r.message);
      reset();
      onDone();
    });

  return (
    <AppModal visible={!!page} onClose={close} title="Withdraw From Page">
      <Message>{error}</Message>
      <Field
        editable={false}
        value={page ? `Page No: ${page.pageNumber} | Available: ₦${money(page.balance)}` : ''}
      />
      <Field
        keyboardType="decimal-pad"
        placeholder="Enter Amount"
        value={amount}
        onChangeText={setAmount}
      />
      <Field
        secureTextEntry
        placeholder="Enter Password"
        value={password}
        onChangeText={setPassword}
      />
      <Field
        placeholder="Account Number/Bank eg 2332326278-UBA"
        keyboardType="default"
        maxLength={30}
        value={destination}
        onChangeText={setDestination}
      />
      <Button title="Withdraw Now" onPress={submit} loading={busy} />
    </AppModal>
  );
}

/* ---------------- Initial deposit ---------------- */
export function InitialDepositModal({ visible, onClose, onDone }) {
  const [amount, setAmount] = useState('');
  const { busy, error, setError, run } = useSubmit();

  const close = () => { setError(''); onClose(); };

  const save = () =>
    run(async () => {
      const r = await api.initialDeposit(amount);
      notify('Done', r.message);
      setAmount('');
      onDone();
    });

  return (
    <AppModal visible={visible} onClose={close} title="Initial Deposit Required For New Page In The Passbook">
      <Message>{error}</Message>
      <Field
        keyboardType="decimal-pad"
        placeholder="Enter Initial Deposit"
        value={amount}
        onChangeText={setAmount}
      />
      <Button title="Save Initial Deposit" onPress={save} loading={busy} />
    </AppModal>
  );
}

/* ---------------- Receipt upload ---------------- */
export function ReceiptModal({ transactionId, onClose, onDone }) {
  const [asset, setAsset] = useState(null);
  const { busy, error, setError, run } = useSubmit();

  const close = () => { setAsset(null); setError(''); onClose(); };

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets?.length) {
      setAsset(res.assets[0]);
      setError('');
    }
  };

  const upload = () =>
    run(async () => {
      if (!asset) throw new Error('Please choose a receipt file.');
      if (asset.size && asset.size > 5 * 1024 * 1024) throw new Error('File too large (max 5MB).');
      const r = await api.uploadReceipt(transactionId, asset);
      notify('Done', r.message);
      setAsset(null);
      onDone();
    });

  return (
    <AppModal visible={!!transactionId} onClose={close} title="Upload Receipt">
      <Message>{error}</Message>
      <Pressable onPress={pick} style={s.picker}>
        <Text style={{ color: colors.text }}>
          {asset ? `📎 ${asset.name}` : 'Choose file (JPG, PNG, WEBP or PDF)'}
        </Text>
      </Pressable>
      <Button title="Upload Receipt" onPress={upload} loading={busy} disabled={!asset} />
    </AppModal>
  );
}

/* ---------------- No-transaction reminder ---------------- */
export function InactivityModal({ visible, info, onClose }) {
  return (
    <AppModal visible={visible} onClose={onClose} title="⏰ No Recent Transaction">
      <Message>{`No transaction on your account for ${info?.days ?? 0} days.`}</Message>
      <Text style={[s.line, { textAlign: 'center', marginBottom: 6 }]}>
        Your last transaction was on{' '}
        <Text style={s.bold}>{info?.lastTransactionDate ?? '—'}</Text>.
      </Text>
      <Text style={[s.line, { textAlign: 'center', marginBottom: 10 }]}>
        Please make your payment to stay on track.
      </Text>
    </AppModal>
  );
}

const s = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: colors.panel,
  },
  line: { color: colors.text, fontSize: 13 },
  label: { color: colors.text, marginTop: 10, fontSize: 13 },
  bold: { fontWeight: 'bold', fontSize: 13, color: colors.text },
  link: { color: colors.primary, textDecorationLine: 'underline', fontWeight: 'bold' },
  picker: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
});