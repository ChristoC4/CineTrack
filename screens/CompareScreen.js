import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Modal, FlatList, TextInput,
  Alert, Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getDiary } from '../utils/storage';
import { COLORS, GENRE_COLORS, DIMENSIONS } from '../utils/theme';

const BLOG_STYLES = [
  {
    key: 'critical',
    label: 'Critical Essay',
    icon: 'newspaper-outline',
    desc: 'Formal, analytical, structured',
  },
  {
    key: 'personal',
    label: 'Personal Blog',
    icon: 'person-circle-outline',
    desc: 'Casual, first-person, opinionated',
  },
  {
    key: 'social',
    label: 'Social Post',
    icon: 'chatbubble-ellipses-outline',
    desc: 'Short, punchy, shareable',
  },
];

function generatePrompt(entryA, entryB, comparison, verdict, style) {
  const tA = entryA.film.title;
  const tB = entryB.film.title;

  const dimSentences = DIMENSIONS.map(d => {
    const winner = comparison[d];
    if (winner === 'A') return `${d}: ${tA} had the stronger ${d.toLowerCase()}.`;
    if (winner === 'B') return `${d}: ${tB} had the stronger ${d.toLowerCase()}.`;
    return `${d}: Both films were equally matched in this area.`;
  }).join('\n');

  const overallA = entryA.overallRating > 0 ? `${entryA.overallRating.toFixed(1)}/5` : 'unrated';
  const overallB = entryB.overallRating > 0 ? `${entryB.overallRating.toFixed(1)}/5` : 'unrated';
  const moodsA = entryA.moodTags?.join(', ') || 'N/A';
  const moodsB = entryB.moodTags?.join(', ') || 'N/A';
  const notesA = entryA.notes || 'No personal notes';
  const notesB = entryB.notes || 'No personal notes';

  if (style === 'critical') {
    return `Write a formal critical essay comparing the films "${tA}" (${entryA.film.year}) and "${tB}" (${entryB.film.year}). Both were directed by ${entryA.film.director} and ${entryB.film.director} respectively.

Personal dimension analysis:
${dimSentences}

Ratings: "${tA}" received ${overallA} overall; "${tB}" received ${overallB}.
Emotional response to "${tA}": ${moodsA}.
Emotional response to "${tB}": ${moodsB}.
Personal verdict: ${verdict || 'No overall verdict given.'}

Write a 500–700 word critical essay for film enthusiasts. Use structured paragraphs with an introduction, a comparative body covering plot, performance, visuals, music, and script, and a conclusion recommending which film to watch first.`;
  }

  if (style === 'personal') {
    return `Write a personal film blog post comparing "${tA}" and "${tB}" as though you just watched both films back-to-back.

My notes on "${tA}": ${notesA}
My notes on "${tB}": ${notesB}

Dimension breakdown (my views):
${dimSentences}

I rated "${tA}" ${overallA} and "${tB}" ${overallB}.
Watching "${tA}" felt: ${moodsA}.
Watching "${tB}" felt: ${moodsB}.
My overall verdict: ${verdict || 'Undecided.'}

Write this in a warm, conversational first-person voice (around 400–500 words). Be honest, include a personal anecdote about the viewing experience, and end with a clear recommendation.`;
  }

  if (style === 'social') {
    return `Write a punchy social media post (Twitter/Instagram caption style, under 280 characters for Twitter or a short paragraph for Instagram) comparing "${tA}" and "${tB}".

Key points: ${DIMENSIONS.map(d => {
      const w = comparison[d];
      return w === 'A' ? `${tA} wins on ${d}` : w === 'B' ? `${tB} wins on ${d}` : `${d} is a draw`;
    }).join(', ')}.

My ratings: ${tA} = ${overallA}, ${tB} = ${overallB}.
Overall verdict: ${verdict || 'Too close to call.'}

Write two versions: one for Twitter (max 280 characters) and one for Instagram (2–3 short paragraphs with emoji). Make it opinionated and engaging.`;
  }

  return '';
}

// ─── Film Picker Modal ─────────────────────────────────────────────────────────
function EntryPickerModal({ visible, entries, onSelect, onClose, exclude }) {
  const [q, setQ] = useState('');
  const available = entries.filter(e => e.id !== exclude?.id);
  const results = q.length < 1
    ? available
    : available.filter(e =>
        e.film?.title?.toLowerCase().includes(q.toLowerCase()) ||
        e.film?.genre?.toLowerCase().includes(q.toLowerCase())
      );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={modal.overlay}>
        <SafeAreaView style={modal.sheet} edges={['top', 'bottom']}>
          <View style={modal.header}>
            <Text style={modal.title}>Select a Film</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={COLORS.sub} />
            </TouchableOpacity>
          </View>
          <View style={modal.searchWrap}>
            <Ionicons name="search-outline" size={15} color={COLORS.sub} style={{ marginRight: 8 }} />
            <TextInput
              style={modal.searchInput}
              placeholder="Search your diary…"
              placeholderTextColor={COLORS.sub}
              value={q}
              onChangeText={setQ}
              autoFocus
            />
          </View>
          <FlatList
            data={results}
            keyExtractor={e => e.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text style={modal.empty}>No diary entries found.</Text>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={modal.row}
                onPress={() => { onSelect(item); setQ(''); onClose(); }}
              >
                <View style={[modal.dot, { backgroundColor: GENRE_COLORS[item.film?.genre] || COLORS.gold }]} />
                <View style={{ flex: 1 }}>
                  <Text style={modal.rowTitle}>{item.film?.title}</Text>
                  <Text style={modal.rowMeta}>
                    {item.film?.year} · {item.film?.genre}
                    {item.overallRating > 0 ? ` · ★ ${item.overallRating.toFixed(1)}` : ''}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// ─── Main Screen ───────────────────────────────────────────────────────────────
export default function CompareScreen({ navigation }) {
  const [entries, setEntries] = useState([]);
  const [entryA, setEntryA] = useState(null);
  const [entryB, setEntryB] = useState(null);
  const [picker, setPicker] = useState(null); // 'A' | 'B' | null
  const [comparison, setComparison] = useState(
    Object.fromEntries(DIMENSIONS.map(d => [d, null]))
  );
  const [verdict, setVerdict] = useState('');
  const [blogStyle, setBlogStyle] = useState('critical');
  const [prompt, setPrompt] = useState('');
  const [copied, setCopied] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getDiary().then(setEntries);
    }, [])
  );

  const setWinner = (dim, side) =>
    setComparison(prev => ({ ...prev, [dim]: prev[dim] === side ? null : side }));

  const generateBlog = () => {
    if (!entryA || !entryB) {
      Alert.alert('Select two films', 'You need to pick both films to compare first.');
      return;
    }
    const p = generatePrompt(entryA, entryB, comparison, verdict, blogStyle);
    setPrompt(p);
  };

  const copyPrompt = () => {
    Clipboard.setString(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const resetComparison = () => {
    setComparison(Object.fromEntries(DIMENSIONS.map(d => [d, null])));
    setPrompt('');
  };

  if (entries.length < 2) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.gateHeader}>
          <Text style={styles.heading}>Compare & Blog</Text>
        </View>
        <View style={styles.gateBody}>
          <Ionicons name="git-compare-outline" size={56} color={COLORS.muted} />
          <Text style={styles.gateTitle}>Not enough entries</Text>
          <Text style={styles.gateSub}>
            Log at least two films in your diary to unlock the Compare & Blog feature.
          </Text>
          <TouchableOpacity
            style={styles.gateBtn}
            onPress={() => navigation.navigate('AddEntry')}
          >
            <Text style={styles.gateBtnText}>Add a Film</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <EntryPickerModal
        visible={picker === 'A'}
        entries={entries}
        exclude={entryB}
        onSelect={e => { setEntryA(e); resetComparison(); }}
        onClose={() => setPicker(null)}
      />
      <EntryPickerModal
        visible={picker === 'B'}
        entries={entries}
        exclude={entryA}
        onSelect={e => { setEntryB(e); resetComparison(); }}
        onClose={() => setPicker(null)}
      />

      <View style={styles.header}>
        <Text style={styles.heading}>Compare & Blog</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* Film Selectors */}
        <View style={styles.selectorRow}>
          <FilmSelectorCard
            label="Film A"
            entry={entryA}
            onPress={() => setPicker('A')}
          />
          <View style={styles.vsCircle}>
            <Text style={styles.vsText}>VS</Text>
          </View>
          <FilmSelectorCard
            label="Film B"
            entry={entryB}
            onPress={() => setPicker('B')}
          />
        </View>

        {/* Dimension Comparison */}
        {entryA && entryB && (
          <>
            <View style={styles.sectionRow}>
              <Ionicons name="stats-chart-outline" size={16} color={COLORS.gold} />
              <Text style={styles.sectionTitle}>Dimension Comparison</Text>
            </View>
            <Text style={styles.sectionSub}>Tap which film was stronger in each area</Text>

            <View style={styles.dimsCard}>
              {DIMENSIONS.map(dim => (
                <View key={dim} style={styles.dimRow}>
                  <TouchableOpacity
                    style={[
                      styles.winBtn,
                      comparison[dim] === 'A' && { backgroundColor: GENRE_COLORS[entryA.film?.genre] + '33', borderColor: GENRE_COLORS[entryA.film?.genre] || COLORS.gold },
                    ]}
                    onPress={() => setWinner(dim, 'A')}
                  >
                    <Text
                      style={[styles.winBtnText, comparison[dim] === 'A' && { color: COLORS.text, fontWeight: '700' }]}
                      numberOfLines={2}
                    >
                      {entryA.film?.title}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.dimCenter}>
                    <Text style={styles.dimName}>{dim}</Text>
                    <TouchableOpacity
                      style={[styles.evenBtn, comparison[dim] === 'even' && styles.evenBtnOn]}
                      onPress={() => setWinner(dim, 'even')}
                    >
                      <Text style={[styles.evenText, comparison[dim] === 'even' && { color: COLORS.gold }]}>
                        Even
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.winBtn,
                      comparison[dim] === 'B' && { backgroundColor: GENRE_COLORS[entryB.film?.genre] + '33', borderColor: GENRE_COLORS[entryB.film?.genre] || COLORS.gold },
                    ]}
                    onPress={() => setWinner(dim, 'B')}
                  >
                    <Text
                      style={[styles.winBtnText, comparison[dim] === 'B' && { color: COLORS.text, fontWeight: '700' }]}
                      numberOfLines={2}
                    >
                      {entryB.film?.title}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Verdict */}
            <Text style={styles.label}>Your Verdict</Text>
            <TextInput
              style={styles.verdictInput}
              value={verdict}
              onChangeText={setVerdict}
              placeholder="e.g. Inception edges it for storytelling tightness…"
              placeholderTextColor={COLORS.sub}
              multiline
            />

            {/* Blog Style */}
            <Text style={styles.label}>Blog Style</Text>
            <View style={styles.styleRow}>
              {BLOG_STYLES.map(s => (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.styleCard, blogStyle === s.key && styles.styleCardOn]}
                  onPress={() => { setBlogStyle(s.key); setPrompt(''); }}
                  activeOpacity={0.8}
                >
                  <Ionicons name={s.icon} size={20} color={blogStyle === s.key ? COLORS.gold : COLORS.sub} />
                  <Text style={[styles.styleName, blogStyle === s.key && { color: COLORS.gold }]}>
                    {s.label}
                  </Text>
                  <Text style={styles.styleDesc}>{s.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Generate Button */}
            <TouchableOpacity style={styles.generateBtn} onPress={generateBlog} activeOpacity={0.85}>
              <Ionicons name="sparkles-outline" size={19} color={COLORS.bg} />
              <Text style={styles.generateText}>Generate Blog Prompt</Text>
            </TouchableOpacity>

            {/* Prompt Output */}
            {prompt.length > 0 && (
              <View style={styles.promptCard}>
                <View style={styles.promptHeader}>
                  <Text style={styles.promptTitle}>📋 Your AI Prompt</Text>
                  <Text style={styles.promptSub}>Paste into ChatGPT, Copilot, or Claude</Text>
                </View>
                <ScrollView style={styles.promptScroll} nestedScrollEnabled>
                  <Text style={styles.promptText}>{prompt}</Text>
                </ScrollView>
                <TouchableOpacity
                  style={[styles.copyBtn, copied && styles.copyBtnDone]}
                  onPress={copyPrompt}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={copied ? 'checkmark-circle-outline' : 'copy-outline'}
                    size={18}
                    color={copied ? COLORS.green : COLORS.bg}
                  />
                  <Text style={[styles.copyBtnText, copied && { color: COLORS.green }]}>
                    {copied ? 'Copied!' : 'Copy to Clipboard'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}

        {(!entryA || !entryB) && (
          <View style={styles.hint}>
            <Ionicons name="information-circle-outline" size={16} color={COLORS.sub} />
            <Text style={styles.hintText}>
              Select two films above to begin the comparison and generate your blog prompt.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function FilmSelectorCard({ label, entry, onPress }) {
  const color = entry ? (GENRE_COLORS[entry.film?.genre] || COLORS.gold) : COLORS.border;
  return (
    <TouchableOpacity
      style={[styles.selectorCard, entry && { borderColor: color + '66', borderWidth: 1.5 }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {entry ? (
        <>
          <View style={[styles.selectorDot, { backgroundColor: color }]} />
          <Text style={styles.selectorFilmTitle} numberOfLines={2}>{entry.film?.title}</Text>
          <Text style={styles.selectorMeta}>
            {entry.film?.year}{entry.overallRating > 0 ? ` · ★${entry.overallRating.toFixed(1)}` : ''}
          </Text>
        </>
      ) : (
        <>
          <Ionicons name="add-circle-outline" size={28} color={COLORS.sub} />
          <Text style={styles.selectorPlaceholder}>{label}</Text>
          <Text style={styles.selectorTap}>Tap to select</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  heading: { fontSize: 26, fontWeight: 'bold', color: COLORS.text },
  gateHeader: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  gateBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  gateTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },
  gateSub: { fontSize: 14, color: COLORS.sub, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  gateBtn: { backgroundColor: COLORS.gold, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 12 },
  gateBtnText: { color: COLORS.bg, fontWeight: 'bold', fontSize: 15 },
  selectorRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 4 },
  selectorCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 14,
    padding: 14, alignItems: 'center', minHeight: 100,
    justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  selectorDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 8 },
  selectorFilmTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  selectorMeta: { fontSize: 11, color: COLORS.sub, marginTop: 4 },
  selectorPlaceholder: { fontSize: 13, fontWeight: '600', color: COLORS.sub, marginTop: 6 },
  selectorTap: { fontSize: 11, color: COLORS.mutedText, marginTop: 2 },
  vsCircle: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.card2,
    justifyContent: 'center', alignItems: 'center', marginHorizontal: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  vsText: { fontSize: 11, fontWeight: 'bold', color: COLORS.sub },
  sectionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginLeft: 8 },
  sectionSub: { fontSize: 12, color: COLORS.sub, marginBottom: 12 },
  dimsCard: { backgroundColor: COLORS.card, borderRadius: 14, paddingHorizontal: 12, marginBottom: 18 },
  dimRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  winBtn: {
    flex: 2, borderRadius: 8, padding: 8, borderWidth: 1,
    borderColor: COLORS.border, alignItems: 'center', backgroundColor: COLORS.card2,
  },
  winBtnText: { fontSize: 11, color: COLORS.sub, textAlign: 'center' },
  dimCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  dimName: { fontSize: 11, color: COLORS.sub, fontWeight: '600', marginBottom: 4, textAlign: 'center' },
  evenBtn: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 3,
  },
  evenBtnOn: { borderColor: COLORS.gold, backgroundColor: COLORS.goldDim },
  evenText: { fontSize: 10, color: COLORS.sub },
  label: { fontSize: 12, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8, marginTop: 4 },
  verdictInput: {
    backgroundColor: COLORS.card, borderRadius: 12,
    padding: 14, color: COLORS.text, fontSize: 14,
    borderWidth: 1, borderColor: COLORS.border,
    marginBottom: 16, minHeight: 70, lineHeight: 22,
  },
  styleRow: { flexDirection: 'row', marginBottom: 16 },
  styleCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 12,
    padding: 12, alignItems: 'center', marginRight: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  styleCardOn: { borderColor: COLORS.gold, backgroundColor: COLORS.goldDim },
  styleName: { fontSize: 12, fontWeight: '700', color: COLORS.sub, marginTop: 6, textAlign: 'center' },
  styleDesc: { fontSize: 10, color: COLORS.mutedText, marginTop: 3, textAlign: 'center' },
  generateBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.gold, borderRadius: 14,
    paddingVertical: 15, marginBottom: 16,
  },
  generateText: { color: COLORS.bg, fontWeight: 'bold', fontSize: 16, marginLeft: 8 },
  promptCard: {
    backgroundColor: COLORS.card, borderRadius: 14,
    overflow: 'hidden', marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.goldDim,
  },
  promptHeader: { padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  promptTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  promptSub: { fontSize: 12, color: COLORS.sub, marginTop: 2 },
  promptScroll: { maxHeight: 240, padding: 14 },
  promptText: { fontSize: 12, color: COLORS.sub, lineHeight: 20 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.gold, paddingVertical: 13,
  },
  copyBtnDone: { backgroundColor: COLORS.greenDim },
  copyBtnText: { color: COLORS.bg, fontWeight: 'bold', fontSize: 14, marginLeft: 6 },
  hint: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: COLORS.card, borderRadius: 12, padding: 14,
  },
  hintText: { fontSize: 13, color: COLORS.sub, flex: 1, marginLeft: 8, lineHeight: 20 },
});

const modal = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 12,
    margin: 14, paddingHorizontal: 12, paddingVertical: 10,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  rowTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  rowMeta: { fontSize: 12, color: COLORS.sub, marginTop: 2 },
  empty: { textAlign: 'center', color: COLORS.sub, marginTop: 30, fontSize: 14 },
});
