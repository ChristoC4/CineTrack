import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getDiary } from '../utils/storage';
import { COLORS, GENRE_COLORS, DIMENSIONS } from '../utils/theme';

// ─── Mini bar chart ────────────────────────────────────────────────────────────
function BarChart({ data, maxVal, colorFn }) {
  return (
    <View>
      {data.map(({ label, value, count }) => (
        <View key={label} style={bc.row}>
          <Text style={bc.label} numberOfLines={1}>{label}</Text>
          <View style={bc.track}>
            <View style={[bc.bar, {
              width: maxVal > 0 ? `${(value / maxVal) * 100}%` : '0%',
              backgroundColor: colorFn ? colorFn(label) : COLORS.gold,
            }]} />
          </View>
          <Text style={bc.val}>{typeof value === 'number' && value % 1 !== 0 ? value.toFixed(1) : value}{count !== undefined ? ` (${count})` : ''}</Text>
        </View>
      ))}
    </View>
  );
}

const bc = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  label: { width: 100, fontSize: 12, color: COLORS.sub },
  track: { flex: 1, height: 10, backgroundColor: COLORS.muted, borderRadius: 5, overflow: 'hidden', marginHorizontal: 8 },
  bar: { height: '100%', borderRadius: 5 },
  val: { width: 48, fontSize: 12, color: COLORS.text, textAlign: 'right', fontWeight: '600' },
});

// ─── Stat tile ─────────────────────────────────────────────────────────────────
function Tile({ icon, value, label, color }) {
  return (
    <View style={[s.tile, { borderTopColor: color || COLORS.gold }]}>
      <Ionicons name={icon} size={20} color={color || COLORS.gold} />
      <Text style={s.tileVal}>{value}</Text>
      <Text style={s.tileLbl}>{label}</Text>
    </View>
  );
}

// ─── Section card ──────────────────────────────────────────────────────────────
function Card({ title, icon, children }) {
  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <Ionicons name={icon} size={16} color={COLORS.gold} />
        <Text style={s.cardTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

export default function StatsScreen({ navigation }) {
  const [entries, setEntries] = useState([]);

  useFocusEffect(useCallback(() => { getDiary().then(setEntries); }, []));

  if (entries.length === 0) {
    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={s.header}><Text style={s.heading}>Insights</Text></View>
        <View style={s.empty}>
          <Ionicons name="stats-chart-outline" size={52} color={COLORS.muted} />
          <Text style={s.emptyTitle}>No data yet</Text>
          <Text style={s.emptySub}>Log some films to unlock your insights</Text>
          <TouchableOpacity style={s.emptyBtn} onPress={() => navigation.navigate('AddEntry')}>
            <Text style={s.emptyBtnTxt}>Log a Film</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Calculations ────────────────────────────────────────────────────────────

  const total       = entries.length;
  const rated       = entries.filter(e => e.overallRating > 0);
  const avgRating   = rated.length ? (rated.reduce((s, e) => s + e.overallRating, 0) / rated.length).toFixed(1) : '—';
  const favourites  = entries.filter(e => e.favourite).length;
  const rewatches   = entries.filter(e => e.rewatch).length;
  const completedPc = Math.round((entries.filter(e => e.watchStatus === 'Completed').length / total) * 100);

  // Genre breakdown
  const genreMap = {};
  entries.forEach(e => {
    const g = e.film?.genre || 'Unknown';
    genreMap[g] = (genreMap[g] || 0) + 1;
  });
  const genreData = Object.entries(genreMap)
    .sort((a, b) => b[1] - a[1]).slice(0, 7)
    .map(([label, count]) => ({ label, value: count }));

  // Venue breakdown
  const venueMap = {};
  entries.forEach(e => { const v = e.venue || 'Unknown'; venueMap[v] = (venueMap[v] || 0) + 1; });
  const venueData = Object.entries(venueMap)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({ label, value: count }));

  // Director leaderboard
  const dirMap = {};
  entries.forEach(e => {
    const d = e.film?.director;
    if (!d || d === 'Unknown') return;
    if (!dirMap[d]) dirMap[d] = { count: 0, total: 0 };
    dirMap[d].count++;
    if (e.overallRating > 0) dirMap[d].total += e.overallRating;
  });
  const dirData = Object.entries(dirMap)
    .filter(([, v]) => v.count >= 1)
    .sort((a, b) => b[1].count - a[1].count).slice(0, 5)
    .map(([label, v]) => ({ label, value: v.count, avg: v.count ? (v.total / v.count).toFixed(1) : '—' }));

  // Dimension averages
  const dimTotals = Object.fromEntries(DIMENSIONS.map(d => [d, { total: 0, count: 0 }]));
  entries.forEach(e => {
    if (!e.ratings) return;
    DIMENSIONS.forEach(d => {
      if (e.ratings[d] > 0) { dimTotals[d].total += e.ratings[d]; dimTotals[d].count++; }
    });
  });
  const dimData = DIMENSIONS
    .map(d => ({ label: d, value: dimTotals[d].count > 0 ? parseFloat((dimTotals[d].total / dimTotals[d].count).toFixed(2)) : 0 }))
    .filter(d => d.value > 0);
  const maxDim = Math.max(...dimData.map(d => d.value), 1);

  // Monthly activity (last 6 months)
  const monthlyMap = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('default', { month: 'short' });
    monthlyMap[key] = { label, count: 0 };
  }
  entries.forEach(e => {
    if (!e.createdAt) return;
    const d = new Date(e.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyMap[key]) monthlyMap[key].count++;
  });
  const monthData = Object.values(monthlyMap).map(m => ({ label: m.label, value: m.count }));
  const maxMonth = Math.max(...monthData.map(m => m.value), 1);

  // Top mood tags
  const moodMap = {};
  entries.forEach(e => e.moodTags?.forEach(t => { moodMap[t] = (moodMap[t] || 0) + 1; }));
  const moodData = Object.entries(moodMap).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // Companion habits
  const compMap = {};
  entries.forEach(e => { const c = e.companions || 'Alone'; compMap[c] = (compMap[c] || 0) + 1; });
  const compTop = Object.entries(compMap).sort((a, b) => b[1] - a[1])[0];

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}><Text style={s.heading}>Insights</Text></View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

        {/* Top tiles */}
        <View style={s.tilesRow}>
          <Tile icon="film-outline"    value={total}        label="Films Logged" />
          <Tile icon="star-outline"    value={avgRating}    label="Avg Rating"   color={COLORS.gold} />
          <Tile icon="heart-outline"   value={favourites}   label="Favourites"   color={COLORS.red} />
          <Tile icon="repeat-outline"  value={rewatches}    label="Rewatchable"  color={COLORS.green} />
        </View>

        {/* Completion % */}
        <View style={s.completionCard}>
          <Text style={s.completionLabel}>Completion rate</Text>
          <View style={s.completionTrack}>
            <View style={[s.completionFill, { width: `${completedPc}%` }]} />
          </View>
          <Text style={s.completionPc}>{completedPc}% completed</Text>
        </View>

        {/* Monthly activity */}
        <Card title="Monthly Activity" icon="calendar-outline">
          <View style={s.monthRow}>
            {monthData.map(m => (
              <View key={m.label} style={s.monthCol}>
                <View style={s.monthTrack}>
                  <View style={[s.monthBar, { height: maxMonth > 0 ? `${(m.value / maxMonth) * 100}%` : '0%' }]} />
                </View>
                <Text style={s.monthLabel}>{m.label}</Text>
                {m.value > 0 && <Text style={s.monthCount}>{m.value}</Text>}
              </View>
            ))}
          </View>
        </Card>

        {/* Genre breakdown */}
        <Card title="Genre Breakdown" icon="grid-outline">
          <BarChart
            data={genreData}
            maxVal={Math.max(...genreData.map(g => g.value), 1)}
            colorFn={label => GENRE_COLORS[label] || COLORS.gold}
          />
        </Card>

        {/* Dimension averages */}
        {dimData.length > 0 && (
          <Card title="Your Rating Tendencies" icon="stats-chart-outline">
            <BarChart data={dimData} maxVal={5} colorFn={() => COLORS.gold} />
            <Text style={s.dimNote}>Scores out of 5 — averaged across all entries</Text>
          </Card>
        )}

        {/* Director leaderboard */}
        {dirData.length > 0 && (
          <Card title="Favourite Directors" icon="camera-outline">
            {dirData.map((d, i) => (
              <View key={d.label} style={s.dirRow}>
                <Text style={s.dirRank}>{i + 1}</Text>
                <Text style={s.dirName} numberOfLines={1}>{d.label}</Text>
                <Text style={s.dirCount}>{d.value} film{d.value !== 1 ? 's' : ''}</Text>
                {d.avg !== '—' && <Text style={s.dirAvg}>★ {d.avg}</Text>}
              </View>
            ))}
          </Card>
        )}

        {/* Venue habits */}
        <Card title="Viewing Venues" icon="tv-outline">
          <BarChart
            data={venueData}
            maxVal={Math.max(...venueData.map(v => v.value), 1)}
            colorFn={() => COLORS.blue}
          />
        </Card>

        {/* Companion habits */}
        {compTop && (
          <Card title="Watching Habits" icon="people-outline">
            <View style={s.habitRow}>
              <Ionicons name="people-circle-outline" size={18} color={COLORS.gold} />
              <Text style={s.habitText}>
                You mostly watch <Text style={{ color: COLORS.gold, fontWeight: '700' }}>{compTop[0]}</Text> ({compTop[1]} film{compTop[1] !== 1 ? 's' : ''})
              </Text>
            </View>
          </Card>
        )}

        {/* Mood tags cloud */}
        {moodData.length > 0 && (
          <Card title="Most Common Feelings" icon="happy-outline">
            <View style={s.moodWrap}>
              {moodData.map(([tag, count]) => (
                <View key={tag} style={s.moodTag}>
                  <Text style={s.moodTagTxt}>{tag}</Text>
                  <View style={s.moodCount}><Text style={s.moodCountTxt}>{count}</Text></View>
                </View>
              ))}
            </View>
          </Card>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  heading: { fontSize: 26, fontWeight: 'bold', color: COLORS.text },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 14, marginBottom: 6 },
  emptySub: { fontSize: 13, color: COLORS.sub, textAlign: 'center' },
  emptyBtn: { backgroundColor: COLORS.gold, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 12, marginTop: 20 },
  emptyBtnTxt: { color: COLORS.bg, fontWeight: 'bold', fontSize: 15 },
  tilesRow: { flexDirection: 'row', marginBottom: 12 },
  tile: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 12,
    alignItems: 'center', marginRight: 8, borderTopWidth: 2, borderTopColor: COLORS.gold,
  },
  tileVal: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginTop: 6, marginBottom: 2 },
  tileLbl: { fontSize: 9, color: COLORS.sub, textAlign: 'center' },
  completionCard: { backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 12 },
  completionLabel: { fontSize: 12, color: COLORS.sub, marginBottom: 8 },
  completionTrack: { height: 8, backgroundColor: COLORS.muted, borderRadius: 4, overflow: 'hidden' },
  completionFill: { height: '100%', backgroundColor: COLORS.green, borderRadius: 4 },
  completionPc: { fontSize: 12, color: COLORS.green, marginTop: 6, fontWeight: '600' },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginLeft: 8 },
  monthRow: { flexDirection: 'row', alignItems: 'flex-end', height: 80 },
  monthCol: { flex: 1, alignItems: 'center' },
  monthTrack: { height: 60, width: 20, backgroundColor: COLORS.muted, borderRadius: 4, overflow: 'hidden', justifyContent: 'flex-end' },
  monthBar: { width: '100%', backgroundColor: COLORS.gold, borderRadius: 4 },
  monthLabel: { fontSize: 10, color: COLORS.sub, marginTop: 4 },
  monthCount: { fontSize: 10, color: COLORS.gold, fontWeight: '700' },
  dimNote: { fontSize: 11, color: COLORS.mutedText, marginTop: 6 },
  dirRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  dirRank: { fontSize: 16, fontWeight: 'bold', color: COLORS.gold, width: 24, marginRight: 10 },
  dirName: { flex: 1, fontSize: 13, color: COLORS.text },
  dirCount: { fontSize: 12, color: COLORS.sub, marginRight: 10 },
  dirAvg: { fontSize: 12, color: COLORS.gold, fontWeight: '700' },
  habitRow: { flexDirection: 'row', alignItems: 'center' },
  habitText: { fontSize: 13, color: COLORS.sub, flex: 1, marginLeft: 10, lineHeight: 20 },
  moodWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  moodTag: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 20,
    backgroundColor: COLORS.goldDim, paddingHorizontal: 10, paddingVertical: 6,
    marginRight: 8, marginBottom: 8,
  },
  moodTagTxt: { fontSize: 12, color: COLORS.gold, fontWeight: '600' },
  moodCount: { backgroundColor: COLORS.gold, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 6 },
  moodCountTxt: { fontSize: 10, color: COLORS.bg, fontWeight: 'bold' },
});
