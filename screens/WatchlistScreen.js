import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, Modal, ScrollView, Animated, PanResponder, Alert, Image, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getWatchlist, addToWatchlist, removeFromWatchlist, updateWatchlistItem } from '../utils/storage';
import { searchOMDB, fetchOMDBDetails } from '../utils/omdb';
import { FILMS } from '../data/films';
import { COLORS, GENRE_COLORS } from '../utils/theme';

const PRIORITIES = ['Must Watch', 'High', 'Normal', 'Low'];
const PRIORITY_COLORS = {
  'Must Watch': '#e4b44a',
  'High': '#ff6b35',
  'Normal': '#3d8bff',
  'Low': '#555',
};

// ─── Add Film Modal ────────────────────────────────────────────────────────────
function AddFilmModal({ visible, onAdd, onClose }) {
  const [query, setQuery]         = useState('');
  const [localResults, setLocal]  = useState(FILMS.slice(0, 10));
  const [omdbResults, setOmdb]    = useState([]);
  const [loading, setLoading]     = useState(false);
  const [fetchingId, setFetching] = useState(null);
  const [priority, setPriority]   = useState('Normal');
  const [notes, setNotes]         = useState('');
  const [step, setStep]           = useState('search'); // 'search' | 'details'
  const [chosenFilm, setChosen]   = useState(null);
  const debounceRef               = useRef(null);

  const reset = () => { setQuery(''); setLocal(FILMS.slice(0,10)); setOmdb([]); setStep('search'); setChosen(null); setPriority('Normal'); setNotes(''); };

  const handleChange = text => {
    setQuery(text);
    const q = text.toLowerCase();
    setLocal(q.length < 1 ? FILMS.slice(0,10) : FILMS.filter(f => f.title.toLowerCase().includes(q) || f.director.toLowerCase().includes(q)));
    clearTimeout(debounceRef.current);
    if (q.length >= 2) {
      setLoading(true);
      debounceRef.current = setTimeout(async () => { const r = await searchOMDB(text); setOmdb(r); setLoading(false); }, 700);
    } else { setOmdb([]); setLoading(false); }
  };

  const pickOMDB = async item => {
    setFetching(item.imdbID);
    const detail = await fetchOMDBDetails(item.imdbID);
    setFetching(null);
    setChosen(detail || item);
    setStep('details');
  };

  const pickLocal = item => { setChosen(item); setStep('details'); };

  const handleAdd = async () => {
    const item = { id: `wl_${Date.now()}`, film: chosenFilm, priority, notes, addedAt: Date.now() };
    const result = await addToWatchlist(item);
    if (result?.error) { Alert.alert('Already in watchlist', result.error); return; }
    reset(); onAdd(); onClose();
  };

  const Row = ({ item, fromOMDB }) => (
    <TouchableOpacity style={m.row} onPress={() => fromOMDB ? pickOMDB(item) : pickLocal(item)} activeOpacity={0.75}>
      {item.poster
        ? <Image source={{ uri: item.poster }} style={m.poster} />
        : <View style={[m.posterBox, { backgroundColor: GENRE_COLORS[item.genre] || COLORS.muted }]}>
            <Ionicons name="film-outline" size={14} color="#fff" />
          </View>
      }
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={m.rowTitle} numberOfLines={1}>{item.title}</Text>
          {fromOMDB && <View style={m.badge}><Text style={m.badgeTxt}>OMDB</Text></View>}
        </View>
        <Text style={m.rowMeta}>{item.year || '—'}{item.genre ? ` · ${item.genre}` : ''}</Text>
        {item.imdbRating && <Text style={m.imdbTxt}>⭐ {item.imdbRating}</Text>}
      </View>
      {fetchingId === item.imdbID
        ? <ActivityIndicator size="small" color={COLORS.gold} />
        : <Ionicons name="chevron-forward" size={14} color={COLORS.sub} />
      }
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={m.overlay}>
        <SafeAreaView style={m.sheet} edges={['top','bottom']}>
          <View style={m.header}>
            <TouchableOpacity onPress={() => { if (step === 'details') setStep('search'); else { reset(); onClose(); } }}>
              <Ionicons name={step === 'details' ? 'chevron-back' : 'close'} size={22} color={COLORS.sub} />
            </TouchableOpacity>
            <Text style={m.title}>{step === 'search' ? 'Add to Watchlist' : 'Set Priority'}</Text>
            <View style={{ width: 22 }} />
          </View>

          {step === 'search' ? (
            <>
              <View style={m.searchBox}>
                <Ionicons name="search-outline" size={15} color={COLORS.sub} style={{ marginRight: 8 }} />
                <TextInput
                  style={m.searchInput} placeholder="Search OMDB or catalog…"
                  placeholderTextColor={COLORS.sub} value={query} onChangeText={handleChange} autoFocus
                />
                {loading && <ActivityIndicator size="small" color={COLORS.gold} />}
              </View>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 60 }}>
                {localResults.length > 0 && (
                  <><Text style={m.groupLabel}>Catalog</Text>{localResults.map(f => <Row key={f.id} item={f} fromOMDB={false} />)}</>
                )}
                {omdbResults.length > 0 && (
                  <><Text style={m.groupLabel}>Live from OMDB</Text>{omdbResults.map(f => <Row key={f.imdbID} item={f} fromOMDB={true} />)}</>
                )}
              </ScrollView>
            </>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
              {/* Film preview */}
              <View style={m.previewCard}>
                {chosenFilm?.poster
                  ? <Image source={{ uri: chosenFilm.poster }} style={m.previewPoster} />
                  : <View style={[m.previewPosterBox, { backgroundColor: GENRE_COLORS[chosenFilm?.genre] || COLORS.muted }]}>
                      <Ionicons name="film-outline" size={26} color="#fff" />
                    </View>
                }
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={m.previewTitle}>{chosenFilm?.title}</Text>
                  <Text style={m.previewMeta}>{chosenFilm?.year} · {chosenFilm?.genre}</Text>
                  {chosenFilm?.imdbRating && <Text style={m.imdbTxt}>⭐ IMDb {chosenFilm?.imdbRating}</Text>}
                  {chosenFilm?.director && <Text style={m.previewMeta}>{chosenFilm.director}</Text>}
                </View>
              </View>

              <Text style={m.secLabel}>Priority</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {PRIORITIES.map(p => (
                  <TouchableOpacity key={p}
                    style={[m.priChip, priority === p && { borderColor: PRIORITY_COLORS[p], backgroundColor: PRIORITY_COLORS[p] + '22' }]}
                    onPress={() => setPriority(p)}>
                    <Text style={[m.priTxt, priority === p && { color: PRIORITY_COLORS[p], fontWeight: '700' }]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[m.secLabel, { marginTop: 20 }]}>Why you want to watch (optional)</Text>
              <TextInput
                style={m.notesInput} value={notes} onChangeText={setNotes}
                placeholder="Recommended by a friend, saw a trailer…"
                placeholderTextColor={COLORS.sub} multiline
              />

              <TouchableOpacity style={m.addBtn} onPress={handleAdd} activeOpacity={0.8}>
                <Ionicons name="bookmark-outline" size={18} color={COLORS.bg} />
                <Text style={m.addBtnTxt}>Add to Watchlist</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// ─── Swipeable Row ────────────────────────────────────────────────────────────
function SwipeRow({ onDelete, children }) {
  const tx = useRef(new Animated.Value(0)).current;
  const open = useRef(false);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8,
    onPanResponderMove: (_, { dx }) => { if (dx < 0) tx.setValue(Math.max(dx, -80)); if (dx > 0 && open.current) tx.setValue(Math.min(dx - 80, 0)); },
    onPanResponderRelease: (_, { dx }) => {
      if (dx < -40) { Animated.spring(tx, { toValue: -80, useNativeDriver: true }).start(); open.current = true; }
      else { Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start(); open.current = false; }
    },
  })).current;
  return (
    <View style={{ overflow: 'hidden', marginBottom: 10 }}>
      <View style={s.deleteBack}>
        <TouchableOpacity style={s.deleteBtn} onPress={() =>
          Alert.alert('Remove', 'Remove from watchlist?', [
            { text: 'Cancel', style: 'cancel', onPress: () => { Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start(); open.current = false; }},
            { text: 'Remove', style: 'destructive', onPress: onDelete },
          ])
        }>
          <Ionicons name="trash-outline" size={18} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 10, marginTop: 3, fontWeight: '600' }}>Remove</Text>
        </TouchableOpacity>
      </View>
      <Animated.View style={{ transform: [{ translateX: tx }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function WatchlistScreen({ navigation }) {
  const [items, setItems]       = useState([]);
  const [modalVisible, setModal] = useState(false);
  const [filter, setFilter]      = useState('All');

  useFocusEffect(useCallback(() => { getWatchlist().then(setItems); }, []));

  const reload = () => getWatchlist().then(setItems);

  const handleDelete = async id => {
    const updated = await removeFromWatchlist(id);
    if (updated) setItems(updated);
  };

  const cyclePriority = async item => {
    const idx = PRIORITIES.indexOf(item.priority);
    const next = PRIORITIES[(idx + 1) % PRIORITIES.length];
    const updated = { ...item, priority: next };
    await updateWatchlistItem(updated);
    setItems(prev => prev.map(w => w.id === item.id ? updated : w));
  };

  const moveToLog = item => {
    navigation.navigate('AddEntry', { entry: { film: item.film, watchStatus: 'Completed' } });
  };

  const filters = ['All', ...PRIORITIES];
  const filtered = filter === 'All' ? items : items.filter(w => w.priority === filter);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <AddFilmModal visible={modalVisible} onAdd={reload} onClose={() => setModal(false)} />

      <View style={s.header}>
        <Text style={s.heading}>Watchlist</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => setModal(true)} activeOpacity={0.8}>
          <Ionicons name="add" size={22} color={COLORS.bg} />
        </TouchableOpacity>
      </View>

      {/* Priority filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 44 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        {filters.map(f => (
          <TouchableOpacity key={f}
            style={[s.filterChip, filter === f && { borderColor: PRIORITY_COLORS[f] || COLORS.gold, backgroundColor: (PRIORITY_COLORS[f] || COLORS.gold) + '18' }]}
            onPress={() => setFilter(f)}>
            <Text style={[s.filterTxt, filter === f && { color: PRIORITY_COLORS[f] || COLORS.gold, fontWeight: '700' }]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 4 }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="bookmark-outline" size={48} color={COLORS.muted} />
            <Text style={s.emptyTitle}>Watchlist is empty</Text>
            <Text style={s.emptySub}>Tap + to add films you want to watch</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => setModal(true)}>
              <Text style={s.emptyBtnTxt}>Add a Film</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <SwipeRow onDelete={() => handleDelete(item.id)}>
            <View style={s.card}>
              {item.film?.poster
                ? <Image source={{ uri: item.film.poster }} style={s.poster} />
                : <View style={[s.posterBox, { backgroundColor: GENRE_COLORS[item.film?.genre] || COLORS.muted }]}>
                    <Ionicons name="film-outline" size={18} color="#fff" />
                  </View>
              }
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.cardTitle} numberOfLines={1}>{item.film?.title}</Text>
                <Text style={s.cardMeta}>{item.film?.year} · {item.film?.genre}</Text>
                {item.film?.imdbRating && <Text style={s.imdbTxt}>⭐ IMDb {item.film.imdbRating}</Text>}
                {item.notes ? <Text style={s.notesTxt} numberOfLines={1}>📝 {item.notes}</Text> : null}
                <View style={{ flexDirection: 'row', marginTop: 8 }}>
                  {/* Priority chip — tap to cycle */}
                  <TouchableOpacity
                    style={[s.priChip, { borderColor: PRIORITY_COLORS[item.priority] || COLORS.sub, backgroundColor: (PRIORITY_COLORS[item.priority] || COLORS.sub) + '1A' }]}
                    onPress={() => cyclePriority(item)}>
                    <Text style={[s.priTxt, { color: PRIORITY_COLORS[item.priority] || COLORS.sub }]}>{item.priority}</Text>
                  </TouchableOpacity>
                  {/* Move to diary */}
                  <TouchableOpacity style={s.logBtn} onPress={() => moveToLog(item)}>
                    <Ionicons name="journal-outline" size={12} color={COLORS.gold} />
                    <Text style={s.logBtnTxt}>Log it</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </SwipeRow>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  heading: { fontSize: 26, fontWeight: 'bold', color: COLORS.text },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.gold, justifyContent: 'center', alignItems: 'center' },
  filterChip: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  filterTxt: { fontSize: 12, color: COLORS.sub },
  card: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 12, padding: 12, alignItems: 'flex-start' },
  poster: { width: 52, height: 74, borderRadius: 6 },
  posterBox: { width: 52, height: 74, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cardMeta: { fontSize: 12, color: COLORS.sub, marginTop: 2 },
  imdbTxt: { fontSize: 11, color: COLORS.gold, marginTop: 2 },
  notesTxt: { fontSize: 11, color: COLORS.sub, marginTop: 3 },
  priChip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginRight: 8 },
  priTxt: { fontSize: 11, fontWeight: '600' },
  logBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.goldDim, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  logBtnTxt: { fontSize: 11, color: COLORS.gold, marginLeft: 4, fontWeight: '600' },
  deleteBack: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 80, backgroundColor: COLORS.red, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  deleteBtn: { alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: COLORS.text, marginTop: 14, marginBottom: 6 },
  emptySub: { fontSize: 13, color: COLORS.sub, textAlign: 'center' },
  emptyBtn: { backgroundColor: COLORS.gold, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 11, marginTop: 18 },
  emptyBtnTxt: { color: COLORS.bg, fontWeight: 'bold', fontSize: 14 },
});

const m = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 12, margin: 14, paddingHorizontal: 12, paddingVertical: 10 },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  groupLabel: { fontSize: 11, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  poster: { width: 38, height: 54, borderRadius: 4, marginRight: 12 },
  posterBox: { width: 38, height: 54, borderRadius: 4, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1 },
  rowMeta: { fontSize: 11, color: COLORS.sub, marginTop: 2 },
  imdbTxt: { fontSize: 11, color: COLORS.gold, marginTop: 2 },
  badge: { backgroundColor: COLORS.goldDim, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 6 },
  badgeTxt: { fontSize: 9, color: COLORS.gold, fontWeight: 'bold' },
  previewCard: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 20 },
  previewPoster: { width: 60, height: 88, borderRadius: 6 },
  previewPosterBox: { width: 60, height: 88, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  previewTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  previewMeta: { fontSize: 12, color: COLORS.sub, marginTop: 3 },
  secLabel: { fontSize: 12, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  priChip: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  priTxt: { fontSize: 13, color: COLORS.sub },
  notesInput: { backgroundColor: COLORS.card, borderRadius: 10, padding: 14, color: COLORS.text, fontSize: 14, borderWidth: 1, borderColor: COLORS.border, minHeight: 80 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gold, borderRadius: 14, paddingVertical: 15, marginTop: 20 },
  addBtnTxt: { color: COLORS.bg, fontWeight: 'bold', fontSize: 16, marginLeft: 8 },
});
