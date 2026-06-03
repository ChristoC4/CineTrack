import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  StyleSheet, Modal, FlatList, Alert, Switch, Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FILMS } from '../data/films';
import { saveEntry, calcOverall } from '../utils/storage';
import { searchOMDB, fetchOMDBDetails } from '../utils/omdb';
import { COLORS, GENRE_COLORS, VENUES, COMPANIONS, DIMENSIONS, WATCH_STATUSES } from '../utils/theme';
import StarRating from '../components/StarRating';
import MoodPicker from '../components/MoodPicker';

// ─── Film Picker Modal ────────────────────────────────────────────────────────
function FilmPickerModal({ visible, onSelect, onClose }) {
  const [query, setQuery]         = useState('');
  const [localResults, setLocal]  = useState(FILMS.slice(0, 12));
  const [omdbResults, setOmdb]    = useState([]);
  const [omdbLoading, setLoading] = useState(false);
  const [fetchingId, setFetching] = useState(null);
  const debounceRef               = useRef(null);

  const handleChange = text => {
    setQuery(text);
    const q = text.toLowerCase().trim();
    setLocal(q.length < 1 ? FILMS.slice(0, 12) :
      FILMS.filter(f =>
        f.title.toLowerCase().includes(q) ||
        f.director.toLowerCase().includes(q) ||
        f.genre.toLowerCase().includes(q)
      )
    );
    clearTimeout(debounceRef.current);
    if (q.length >= 2) {
      setLoading(true);
      debounceRef.current = setTimeout(async () => {
        const r = await searchOMDB(text);
        setOmdb(r); setLoading(false);
      }, 700);
    } else { setOmdb([]); setLoading(false); }
  };

  const pickOMDB = async item => {
    setFetching(item.imdbID);
    const detail = await fetchOMDBDetails(item.imdbID);
    setFetching(null);
    onSelect(detail || item);
    setQuery(''); setOmdb([]); onClose();
  };

  const pickLocal = item => {
    onSelect(item); setQuery(''); setOmdb([]); onClose();
  };

  const Row = ({ item, fromOMDB }) => (
    <TouchableOpacity
      style={modal.row}
      onPress={() => fromOMDB ? pickOMDB(item) : pickLocal(item)}
      activeOpacity={0.75}
    >
      {item.poster
        ? <Image source={{ uri: item.poster }} style={modal.poster} />
        : <View style={[modal.posterBox, { backgroundColor: GENRE_COLORS[item.genre] || COLORS.muted }]}>
            <Ionicons name="film-outline" size={14} color="#fff" />
          </View>
      }
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={modal.rowTitle} numberOfLines={1}>{item.title}</Text>
          {fromOMDB && <View style={modal.badge}><Text style={modal.badgeTxt}>OMDB</Text></View>}
        </View>
        <Text style={modal.rowMeta}>
          {item.year || '—'}{item.genre ? ` · ${item.genre}` : ''}
          {item.director ? ` · ${item.director}` : ''}
        </Text>
        {item.imdbRating && <Text style={modal.imdbTxt}>⭐ IMDb {item.imdbRating}</Text>}
      </View>
      {fetchingId === item.imdbID
        ? <ActivityIndicator size="small" color={COLORS.gold} />
        : <Ionicons name="chevron-forward" size={14} color={COLORS.sub} />
      }
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={modal.overlay}>
        <SafeAreaView style={modal.sheet} edges={['top','bottom']}>
          <View style={modal.header}>
            <Text style={modal.title}>Select a Film</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={COLORS.sub} />
            </TouchableOpacity>
          </View>
          <View style={modal.searchBox}>
            <Ionicons name="search-outline" size={15} color={COLORS.sub} style={{ marginRight: 8 }} />
            <TextInput
              style={modal.searchInput}
              placeholder="Search any film — OMDB live + catalog…"
              placeholderTextColor={COLORS.sub}
              value={query} onChangeText={handleChange} autoFocus
            />
            {omdbLoading && <ActivityIndicator size="small" color={COLORS.gold} style={{ marginLeft: 6 }} />}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 60 }}>
            {query.length > 1 && (
              <TouchableOpacity style={modal.customRow}
                onPress={() => pickLocal({ id: `c_${Date.now()}`, title: query, year: null, director: '', genre: 'Drama', cast: '', runtime: '', plot: '', poster: null })}>
                <Ionicons name="add-circle-outline" size={18} color={COLORS.gold} />
                <Text style={modal.customTxt}>Add "{query}" manually</Text>
              </TouchableOpacity>
            )}
            {localResults.length > 0 && (
              <>
                <Text style={modal.groupLabel}>{query.length < 1 ? 'Catalog' : 'From catalog'}</Text>
                {localResults.map(f => <Row key={f.id} item={f} fromOMDB={false} />)}
              </>
            )}
            {omdbResults.length > 0 && (
              <>
                <Text style={modal.groupLabel}>Live from OMDB</Text>
                {omdbResults.map(f => <Row key={f.imdbID} item={f} fromOMDB={true} />)}
              </>
            )}
            {query.length >= 2 && !omdbLoading && localResults.length === 0 && omdbResults.length === 0 &&
              <Text style={modal.noResults}>No results. Try a different title.</Text>}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// ─── Chip Row ─────────────────────────────────────────────────────────────────
function ChipRow({ items, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {items.map(item => {
        const on = value === item;
        return (
          <TouchableOpacity key={item} style={[chip.wrap, on && chip.on]} onPress={() => onChange(item)}>
            <Text style={[chip.txt, on && chip.txtOn]}>{item}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function AddEntryScreen({ navigation, route }) {
  const existing = route.params?.entry;
  const [pickerVisible, setPickerVisible] = useState(false);
  const [film, setFilm]             = useState(existing?.film || null);
  const [dateWatched, setDate]      = useState(existing?.dateWatched || new Date().toLocaleDateString('en-GB'));
  const [venue, setVenue]           = useState(existing?.venue || 'Cinema');
  const [companions, setCompanions] = useState(existing?.companions || 'Alone');
  const [moodTags, setMoodTags]     = useState(existing?.moodTags || []);
  const [ratings, setRatings]       = useState(existing?.ratings || { Plot:0, Acting:0, Cinematography:0, Score:0, Screenplay:0 });
  const [notes, setNotes]           = useState(existing?.notes || '');
  const [quote, setQuote]           = useState(existing?.quote || '');
  const [watchStatus, setStatus]    = useState(existing?.watchStatus || 'Completed');
  const [rewatch, setRewatch]       = useState(existing?.rewatch || false);
  const [recommend, setRecommend]   = useState(existing?.recommend !== false);
  const [favourite, setFavourite]   = useState(existing?.favourite || false);
  const [saving, setSaving]         = useState(false);

  const setRating = (dim, val) => setRatings(prev => ({ ...prev, [dim]: val }));
  const overall = calcOverall(ratings);

  const handleSave = async () => {
    if (!film) { Alert.alert('No film selected', 'Please pick a film first.'); return; }
    setSaving(true);
    await saveEntry({
      id: existing?.id || `entry_${Date.now()}`,
      film, dateWatched, venue, companions, moodTags, ratings,
      overallRating: overall, notes, quote, watchStatus, rewatch, recommend, favourite,
      createdAt: existing?.createdAt || Date.now(), updatedAt: Date.now(),
    });
    setSaving(false);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={s.safe} edges={['top','bottom']}>
      <FilmPickerModal visible={pickerVisible} onSelect={setFilm} onClose={() => setPickerVisible(false)} />

      <View style={s.navHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top:10,bottom:10,left:10,right:10 }}>
          <Ionicons name="chevron-down" size={26} color={COLORS.sub} />
        </TouchableOpacity>
        <Text style={s.navTitle}>{existing ? 'Edit Entry' : 'New Diary Entry'}</Text>
        <TouchableOpacity onPress={() => setFavourite(f => !f)} hitSlop={{ top:10,bottom:10,left:10,right:10 }}>
          <Ionicons name={favourite ? 'heart' : 'heart-outline'} size={22} color={favourite ? COLORS.red : COLORS.sub} />
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={{ paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* ── Film Selector ── */}
        <Sec label="Film">
          <TouchableOpacity style={[s.filmPicker, film && s.filmPickerFilled]} onPress={() => setPickerVisible(true)} activeOpacity={0.8}>
            {film ? (
              <View style={{ flexDirection: 'row' }}>
                {film.poster
                  ? <Image source={{ uri: film.poster }} style={s.poster} />
                  : <View style={[s.posterBox, { backgroundColor: GENRE_COLORS[film.genre] || COLORS.muted }]}>
                      <Ionicons name="film-outline" size={20} color="#fff" />
                    </View>
                }
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.filmTitle}>{film.title}</Text>
                  <Text style={s.filmMeta}>{film.year ? `${film.year} · ` : ''}{film.genre}{film.director ? ` · ${film.director}` : ''}</Text>
                  {film.imdbRating && <Text style={s.imdbBadge}>⭐ IMDb {film.imdbRating}</Text>}
                  {film.runtime && <Text style={s.filmMeta}>{film.runtime}</Text>}
                  {film.plot ? <Text style={s.filmPlot} numberOfLines={2}>{film.plot}</Text> : null}
                  <TouchableOpacity onPress={() => setPickerVisible(true)} style={{ marginTop: 6 }}>
                    <Text style={{ fontSize: 12, color: COLORS.gold }}>Change film →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
                <Ionicons name="search-outline" size={20} color={COLORS.sub} />
                <View style={{ marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.sub }}>Search for a film</Text>
                  <Text style={{ fontSize: 11, color: COLORS.mutedText, marginTop: 2 }}>Live OMDB search + 30-film catalog</Text>
                </View>
              </View>
            )}
          </TouchableOpacity>
        </Sec>

        <Sec label="Watch Status"><ChipRow items={WATCH_STATUSES} value={watchStatus} onChange={setStatus} /></Sec>
        <Sec label="Date Watched">
          <TextInput style={s.input} value={dateWatched} onChangeText={setDate}
            placeholder="dd/mm/yyyy" placeholderTextColor={COLORS.sub} />
        </Sec>
        <Sec label="Where?"><ChipRow items={VENUES} value={venue} onChange={setVenue} /></Sec>
        <Sec label="Watched with…"><ChipRow items={COMPANIONS} value={companions} onChange={setCompanions} /></Sec>
        <Sec label="How did it feel?"><MoodPicker selected={moodTags} onChange={setMoodTags} /></Sec>

        {/* ── Dimension Ratings ── */}
        <Sec label={`Rate each dimension${overall > 0 ? `  ·  Overall ★ ${overall.toFixed(1)}` : ''}`}>
          {DIMENSIONS.map(dim => (
            <View key={dim} style={s.dimRow}>
              <Text style={s.dimLabel}>{dim}</Text>
              <StarRating value={ratings[dim]} onChange={v => setRating(dim, v)} size={24} />
            </View>
          ))}
        </Sec>

        <Sec label="Favourite Quote (optional)">
          <TextInput style={s.input} value={quote} onChangeText={setQuote}
            placeholder='"A line that stuck with you…"' placeholderTextColor={COLORS.sub} />
        </Sec>

        <Sec label="Personal Notes">
          <TextInput style={s.notesInput} value={notes} onChangeText={setNotes}
            placeholder="What stood out? Any memorable scenes or feelings…"
            placeholderTextColor={COLORS.sub} multiline numberOfLines={5} textAlignVertical="top" />
        </Sec>

        <Sec label="Quick Verdicts">
          <Tog icon="repeat-outline" label="Would you rewatch it?" value={rewatch} onChange={setRewatch} />
          <View style={{ height: 1, backgroundColor: COLORS.border }} />
          <Tog icon="share-social-outline" label="Would you recommend it?" value={recommend} onChange={setRecommend} />
        </Sec>

        {film?.cast ? <Sec label="Cast"><Text style={s.castText}>{film.cast}</Text></Sec> : null}

        <TouchableOpacity style={[s.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving} activeOpacity={0.8}>
          <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.bg} />
          <Text style={s.saveBtnText}>{saving ? 'Saving…' : existing ? 'Update Entry' : 'Save to Diary'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Sec({ label, children }) {
  return <View style={s.sec}><Text style={s.secLabel}>{label}</Text>{children}</View>;
}
function Tog({ icon, label, value, onChange }) {
  return (
    <View style={s.togRow}>
      <Ionicons name={icon} size={18} color={COLORS.sub} style={{ marginRight: 10 }} />
      <Text style={s.togLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange}
        trackColor={{ false: COLORS.muted, true: COLORS.gold }}
        thumbColor={value ? COLORS.bg : '#ccc'} />
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  navHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: COLORS.text },
  scroll: { flex: 1, paddingHorizontal: 16 },
  sec: { paddingTop: 20 },
  secLabel: { fontSize: 12, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  filmPicker: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed',
  },
  filmPickerFilled: { borderStyle: 'solid' },
  poster: { width: 60, height: 88, borderRadius: 6 },
  posterBox: { width: 60, height: 88, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  filmTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  filmMeta: { fontSize: 12, color: COLORS.sub, marginTop: 3 },
  imdbBadge: { fontSize: 12, color: COLORS.gold, marginTop: 3 },
  filmPlot: { fontSize: 12, color: COLORS.mutedText, marginTop: 6, lineHeight: 18 },
  input: {
    backgroundColor: COLORS.card, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    color: COLORS.text, fontSize: 14, borderWidth: 1, borderColor: COLORS.border,
  },
  dimRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  dimLabel: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  notesInput: {
    backgroundColor: COLORS.card, borderRadius: 10, padding: 14,
    color: COLORS.text, fontSize: 14, borderWidth: 1, borderColor: COLORS.border,
    minHeight: 110, lineHeight: 22,
  },
  togRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  togLabel: { flex: 1, fontSize: 14, color: COLORS.text },
  castText: { fontSize: 13, color: COLORS.sub, lineHeight: 20 },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.gold, borderRadius: 14, paddingVertical: 16, marginTop: 24,
  },
  saveBtnText: { color: COLORS.bg, fontWeight: 'bold', fontSize: 16, marginLeft: 8 },
});

const chip = StyleSheet.create({
  wrap: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginRight: 8 },
  on: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  txt: { fontSize: 13, color: COLORS.sub },
  txtOn: { color: COLORS.gold, fontWeight: '600' },
});

const modal = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card,
    borderRadius: 12, margin: 14, paddingHorizontal: 12, paddingVertical: 10,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  groupLabel: {
    fontSize: 11, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.8,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  poster: { width: 38, height: 54, borderRadius: 4, marginRight: 12 },
  posterBox: { width: 38, height: 54, borderRadius: 4, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1 },
  rowMeta: { fontSize: 11, color: COLORS.sub, marginTop: 2 },
  imdbTxt: { fontSize: 11, color: COLORS.gold, marginTop: 2 },
  badge: { backgroundColor: COLORS.goldDim, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 6 },
  badgeTxt: { fontSize: 9, color: COLORS.gold, fontWeight: 'bold' },
  customRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  customTxt: { fontSize: 14, color: COLORS.gold, marginLeft: 10, fontWeight: '600' },
  noResults: { textAlign: 'center', color: COLORS.sub, marginTop: 24, fontSize: 14 },
});
