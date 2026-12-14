import { StyleSheet, Text, View } from 'react-native';
import { money, shortDate } from '../lib/format';
import { colors } from '../lib/theme';

/** One half of a passbook page (days `from`..`to`). */
function Half({ entries, from, to }) {
  const byDay = {};
  entries.forEach((e) => { byDay[e.day] = e; });

  const rows = [];
  for (let d = from; d <= to; d++) {
    const en = byDay[d];
    rows.push(
      <View key={d} style={s.row}>
        <Text style={[s.cell, s.n, s.bold]}>{d}</Text>
        <Text style={[s.cell, { flex: 1 }]}>{en ? shortDate(en.date) : ''}</Text>
        <Text style={[s.cell, { flex: 1 }]}>{en ? money(en.amount) : ''}</Text>
        <Text
          style={[
            s.cell,
            s.t,
            s.tick,
            { color: en?.status === 'Approved' ? colors.tickGreen : colors.tickRed },
          ]}
        >
          {en ? '✔' : ''}
        </Text>
      </View>
    );
  }

  return (
    <View style={s.table}>
      <View style={s.row}>
        <Text style={[s.cell, s.n, s.th]}>#</Text>
        <Text style={[s.cell, s.th, { flex: 1 }]}>DATE</Text>
        <Text style={[s.cell, s.th, { flex: 1 }]}>AMT CON.</Text>
        <Text style={[s.cell, s.t, s.th]}>T</Text>
      </View>
      {rows}
    </View>
  );
}

export default function PassbookSheet({ page, branch }) {
  return (
    <View style={s.book}>
      <Text pointerEvents="none" style={s.watermark}>ZMS</Text>

      <View style={s.head}>
        <Text style={s.headText}>Deposit Slip</Text>
        <Text style={[s.headText, s.pg]}>PG: {page.pageNumber}</Text>
      </View>

      <Half entries={page.entries} from={1} to={31} />

      {/* <Text style={s.branch}>Branch: {branch}</Text> */}
      {/* <Half entries={page.entries} from={16} to={31} /> */}

      <Text style={s.note}>
        Please ensure there is a corresponding entry in the daily payment chart
      </Text>
    </View>
  );
}

const P = colors.passbook;

const s = StyleSheet.create({
  book: { position: 'relative', backgroundColor: '#fff', padding: 8, borderRadius: 8 },
  watermark: {
    position: 'absolute',
    top: '40%',
    alignSelf: 'center',
    fontSize: 64,
    fontWeight: 'bold',
    color: 'rgba(194,24,91,0.08)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  headText: { color: P, fontWeight: 'bold' },
  pg: { flex: 1, borderWidth: 2, borderColor: P, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 3 },
  table: { borderWidth: 2, borderColor: P, marginBottom: 12 },
  row: { flexDirection: 'row' },
  cell: {
    borderWidth: 0.5,
    borderColor: P,
    paddingVertical: 6,
    paddingHorizontal: 3,
    textAlign: 'center',
    fontSize: 12,
    height: 30,
    color: P,
    backgroundColor: 'rgba(255,255,255,0.7)',
    textAlignVertical: 'center',
  },
  th: { fontSize: 11, fontWeight: 'bold' },
  n: { width: 30 },
  t: { width: 34 },
  bold: { fontWeight: 'bold', fontSize: 11 },
  tick: { fontSize: 17, fontWeight: 'bold' },
  branch: { color: P, fontSize: 12, marginBottom: 4 },
  note: { color: P, fontSize: 11, fontStyle: 'italic', textAlign: 'center', marginTop: 8 },
});
