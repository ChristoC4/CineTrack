import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getDiary } from '../utils/storage';
import { FILMS } from '../data/films';
import { COLORS, GENRE_COLORS, DIMENSIONS } from '../utils/theme';

// ─── Cinematic DNA ─────────────────────────────────────────────────────────────
function getCinematicDNA(entries) {
  if (entries.length < 3) return null;
  const totals = Object.fromEntries(DIMENSIONS.map(d => [d, { sum: 0, n: 0 }]));
  entries.forEach(e => {
    DIMENSIONS.forEach(d => {
      if (e.ratings?.[d] > 0) { totals[d].sum += e.ratings[d]; totals[d].n++; }
    });
  });
  const avgs = DIMENSIONS.map(d => ({ d, avg: totals[d].n > 0 ? totals[d].sum / totals[d].n : 0 }));
  avgs.sort((a, b) => b.avg - a.avg);
  const top = avgs[0].d;
  const map = {
    Plot:           { label: 'Story-First Viewer',    icon: 'book-outline',          desc: 'A compelling narrative is what draws you in most. You remember films by their stories.' },
    Acting:         { label: 'Performance Purist',    icon: 'person-outline',         desc: 'Great acting makes or breaks a film for you. You notice every nuanced expression.' },
    Cinematography: { label: 'Visual Aesthete',       icon: 'eye-outline',            desc: "You're captivated by how films look. Framing, lighting, and camera work define the experience." },
    Score:          { label: 'Audiophile Cinephile',  icon: 'musical-notes-outline',  desc: 'The soundtrack elevates everything. You notice when music and image perfectly align.' },
    Screenplay:     { label: 'Wordsmith Watcher',     icon: 'chatbubble-outline',     desc: 'Dialogue and script craft matter most. A sharp line of dialogue stays with you forever.' },
  };
  return map[top] || null;
}

// ─── Recommendations: films from catalog not yet logged, matching top genre ───
function getRecommendations(entries) {
  if (entries.length < 2) return [];
  const genreCount = {};
  entries.forEach(e => {
    const g = e.film?.genre;
    if (g) genreCount[g] = (genreCount[g] || 0) + 1;
  });
  const loggedTitles = new Set(entries.map(e => e.film?.title));
  const topGenres = Object.entries(genreCount).sort((a, b) => b[1] - a[1]).map(([g]) => g);
  const recs = [];
  for (const genre of topGenres) {
    const matches = FILMS.filter(f => f.genre === genre && !loggedTitles.has(f.title));
    recs.push(...matches);
    if (recs.length >= 5) break;
  }
  return recs.slice(0, 5);
}

export default function HomeScreen({ navigation }) {
  const [entries, setEntries] = useState([]);

  useFocusEffect(useCallback(() => { getDiary().then(setEntries); }, []));

  const total     = entries.length;
  const rated     = entries.filter(e => e.overallRating > 0);
  const avgRating = rated.length ? (rated.reduce((s, e) => s + e.overallRating, 0) / rated.length).toFixed(1) : '—';

  const now       = new Date();
  const thisMonth = entries.filter(e => {
    const d = new Date(e.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const genreCount = {};
  entries.forEach(e => { const g = e.film?.genre; if (g) genreCount[g] = (genreCount[g] || 0) + 1; });
  const topGenre = Object.keys(genreCount).sort((a, b) => genreCount[b] - genreCount[a])[0] || '—';

  const recent  = entries.slice(0, 3);
  const dna     = getCinematicDNA(entries);
  const recs    = getRecommendations(entries);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView style={s.scroll} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

        {/* ── Header ── */}
        <View style={s.header}>
          <View>
            <Text style={s.appTitle}>🎬 CineTrack</Text>
            <Text style={s.appSub}>Your personal film diary</Text>
          </View>
          <TouchableOpacity style={s.addCircle} onPress={() => navigation.navigate('AddEntry')} activeOpacity={0.8}>
            <Ionicons name="add" size={26} color={COLORS.bg} />
          </TouchableOpacity>
        </View>

        {/* ── Stats ── */}
        <View style={s.statsRow}>
          {[
            { icon: 'film-outline',    value: String(total),     label: 'Logged'      },
            { icon: 'star-outline',    value: String(avgRating), label: 'Avg Rating'  },
            { icon: 'calendar-outline',value: String(thisMonth), label: 'This Month'  },
          ].map((st, i) => (
            <View key={i} style={[s.statCard, i < 2 && { marginRight: 10 }]}>
              <Ionicons name={st.icon} size={18} color={COLORS.gold} />
              <Text style={s.statVal}>{st.value}</Text>
              <Text style={s.statLbl}>{st.label}</Text>
            </View>
          ))}
        </View>

        {/* Top genre pill */}
        {topGenre !== '—' && (
          <TouchableOpacity style={s.genrePill} onPress={() => navigation.navigate('Insights')} activeOpacity={0.8}>
            <Ionicons name="ribbon-outline" size={13} color={COLORS.gold} />
            <Text style={s.genrePillTxt}>
              Top genre: <Text style={{ color: COLORS.gold, fontWeight: '700' }}>{topGenre}</Text>
            </Text>
            <Ionicons name="chevron-forward" size={12} color={COLORS.sub} style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        )}

        {/* ── Cinematic DNA ── */}
        {dna && (
          <View style={s.dnaCard}>
            <View style={s.dnaRow}>
              <Ionicons name={dna.icon} size={16} color={COLORS.gold} />
              <Text style={s.dnaEyebrow}>Your Cinematic DNA</Text>
            </View>
            <Text style={s.dnaTitle}>{dna.label}</Text>
            <Text style={s.dnaDesc}>{dna.desc}</Text>
          </View>
        )}

        {/* ── Recent Entries ── */}
        <View style={s.sectionRow}>
          <Text style={s.sectionTitle}>Recent Entries</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Journal')}>
            <Text style={s.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>

        {recent.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="journal-outline" size={44} color={COLORS.muted} />
            <Text style={s.emptyTitle}>No entries yet</Text>
            <Text style={s.emptyText}>Tap + to log your first film experience</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => navigation.navigate('AddEntry')}>
              <Text style={s.emptyBtnTxt}>Write First Entry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          recent.map(entry => (
            <TouchableOpacity key={entry.id} style={s.entryCard}
              onPress={() => navigation.navigate('EntryDetail', { entry })} activeOpacity={0.75}>
              <View style={[s.genreBar, { backgroundColor: GENRE_COLORS[entry.film?.genre] || COLORS.gold }]} />
              <View style={s.entryBody}>
                <Text style={s.entryTitle} numberOfLines={1}>{entry.film?.title}</Text>
                <Text style={s.entryMeta}>{entry.film?.year} · {entry.film?.genre} · {entry.venue}</Text>
                {entry.moodTags?.length > 0 && (
                  <Text style={s.entryMoods} numberOfLines={1}>{entry.moodTags.slice(0, 3).join(' · ')}</Text>
                )}
              </View>
              <View style={s.entryRight}>
                <Text style={s.entryRating}>{entry.overallRating > 0 ? `★ ${entry.overallRating.toFixed(1)}` : '—'}</Text>
                {entry.favourite && <Ionicons name="heart" size={12} color={COLORS.red} style={{ marginTop: 4 }} />}
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* ── Recommended For You ── */}
        {recs.length > 0 && (
          <>
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>Recommended For You</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Discover')}>
                <Text style={s.seeAll}>Browse all →</Text>
              </TouchableOpacity>
            </View>
            <Text style={s.recSub}>Based on your top genres</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 16 }}>
              {recs.map(film => {
                const gc = GENRE_COLORS[film.genre] || COLORS.gold;
                return (
                  <TouchableOpacity key={film.id} style={s.recCard}
                    onPress={() => navigation.navigate('Discover')} activeOpacity={0.8}>
                    <View style={[s.recPoster, { backgroundColor: gc }]}>
                      <Ionicons name="film-outline" size={22} color="#fff" />
                    </View>
                    <Text style={s.recTitle} numberOfLines={2}>{film.title}</Text>
                    <Text style={s.recMeta}>{film.year} · {film.genre}</Text>
                    <View style={[s.recGenreDot, { backgroundColor: gc }]} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        {/* ── Compare CTA ── */}
        {entries.length >= 2 && (
          <>
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>Quick Actions</Text>
            </View>
            <TouchableOpacity style={s.compareCard} onPress={() => navigation.navigate('Compare')} activeOpacity={0.8}>
              <Ionicons name="git-compare-outline" size={22} color={COLORS.gold} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.compareTitle}>Compare & Blog</Text>
                <Text style={s.compareSub}>Pick two films · compare · generate AI blog prompt</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.sub} />
            </TouchableOpacity>
            <TouchableOpacity style={[s.compareCard, { marginTop: 8 }]} onPress={() => navigation.navigate('Insights')} activeOpacity={0.8}>
              <Ionicons name="stats-chart-outline" size={22} color={COLORS.teal} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.compareTitle}>Your Insights</Text>
                <Text style={s.compareSub}>Genre breakdown, top directors, viewing habits</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.sub} />
            </TouchableOpacity>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, paddingBottom: 20 },
  appTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.text },
  appSub: { fontSize: 13, color: COLORS.sub, marginTop: 2 },
  addCircle: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.gold, justifyContent: 'center', alignItems: 'center' },
  statsRow: { flexDirection: 'row', marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 12, alignItems: 'center' },
  statVal: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginTop: 5, marginBottom: 2 },
  statLbl: { fontSize: 10, color: COLORS.sub, textAlign: 'center' },
  genrePill: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, alignSelf: 'flex-start', marginBottom: 14 },
  genrePillTxt: { fontSize: 13, color: COLORS.sub, marginLeft: 6 },
  dnaCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 22, borderLeftWidth: 3, borderLeftColor: COLORS.gold },
  dnaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dnaEyebrow: { fontSize: 11, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 1, marginLeft: 7 },
  dnaTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.gold, marginBottom: 6 },
  dnaDesc: { fontSize: 13, color: COLORS.sub, lineHeight: 20 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  seeAll: { fontSize: 13, color: COLORS.gold },
  recSub: { fontSize: 12, color: COLORS.sub, marginTop: -6, marginBottom: 12 },
  emptyCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 32, alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: COLORS.text, marginTop: 12, marginBottom: 6 },
  emptyText: { fontSize: 13, color: COLORS.sub, textAlign: 'center', lineHeight: 20, marginBottom: 18 },
  emptyBtn: { backgroundColor: COLORS.gold, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 11 },
  emptyBtnTxt: { color: COLORS.bg, fontWeight: 'bold', fontSize: 14 },
  entryCard: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 12, marginBottom: 10, overflow: 'hidden' },
  genreBar: { width: 4 },
  entryBody: { flex: 1, padding: 12 },
  entryTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 3 },
  entryMeta: { fontSize: 12, color: COLORS.sub },
  entryMoods: { fontSize: 11, color: COLORS.gold, marginTop: 5 },
  entryRight: { padding: 12, alignItems: 'center', justifyContent: 'center', minWidth: 52 },
  entryRating: { fontSize: 14, fontWeight: '700', color: COLORS.gold },
  recCard: { backgroundColor: COLORS.card, borderRadius: 12, width: 130, marginRight: 10, padding: 12, marginBottom: 2 },
  recPoster: { width: '100%', height: 70, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  recTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, lineHeight: 18 },
  recMeta: { fontSize: 11, color: COLORS.sub, marginTop: 3 },
  recGenreDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  compareCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.goldDim },
  compareTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  compareSub: { fontSize: 12, color: COLORS.sub, marginTop: 2 },
});
