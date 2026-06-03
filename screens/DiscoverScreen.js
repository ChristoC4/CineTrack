import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, FlatList, Image, ActivityIndicator, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { FILMS } from '../data/films';
import { searchOMDB, fetchOMDBDetails } from '../utils/omdb';
import { getDiary, getWatchlist, addToWatchlist } from '../utils/storage';
import { COLORS, GENRE_COLORS } from '../utils/theme';

const GENRES = ['All','Action','Crime','Drama','Sci-Fi','Thriller',
                 'Comedy','Horror','Romance','Animation','Fantasy','Mystery','Biography'];

// ─── Full Detail Modal ─────────────────────────────────────────────────────────
function FilmDetailModal({ visible, film, loading, onClose, onLog, onWatchlist, isLogged, isWatchlisted }) {
  const gc = film ? (GENRE_COLORS[film.genre] || COLORS.gold) : COLORS.gold;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={md.overlay}>
        <SafeAreaView style={md.sheet} edges={['bottom']}>
          {/* Drag handle */}
          <View style={md.handle} />

          {loading ? (
            <View style={md.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.gold} />
              <Text style={md.loadingTxt}>Fetching details…</Text>
            </View>
          ) : film ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
              {/* Poster + title block */}
              <View style={[md.heroBanner, { backgroundColor: gc + '18' }]}>
                {film.poster
                  ? <Image source={{ uri: film.poster }} style={md.poster} resizeMode="cover" />
                  : <View style={[md.posterPlaceholder, { backgroundColor: gc }]}>
                      <Ionicons name="film-outline" size={44} color="#fff" />
                    </View>
                }
                <View style={md.heroInfo}>
                  <Text style={md.heroTitle}>{film.title}</Text>
                  {film.year   && <Text style={md.heroYear}>{film.year}</Text>}
                  {film.genre  && (
                    <View style={[md.genrePill, { borderColor: gc, backgroundColor: gc + '22' }]}>
                      <Text style={[md.genrePillTxt, { color: gc }]}>{film.genre}</Text>
                    </View>
                  )}
                  {film.imdbRating && (
                    <View style={md.imdbRow}>
                      <Text style={md.imdbStar}>⭐</Text>
                      <Text style={md.imdbVal}>{film.imdbRating}</Text>
                      <Text style={md.imdbLabel}> / 10  IMDb</Text>
                    </View>
                  )}
                  {film.runtime && (
                    <View style={md.metaRow}>
                      <Ionicons name="time-outline" size={13} color={COLORS.sub} />
                      <Text style={md.metaTxt}> {film.runtime}</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={md.body}>
                {/* Director */}
                {film.director ? (
                  <View style={md.infoRow}>
                    <Ionicons name="person-outline" size={15} color={COLORS.sub} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={md.infoLabel}>Director</Text>
                      <Text style={md.infoVal}>{film.director}</Text>
                    </View>
                  </View>
                ) : null}

                {/* Cast */}
                {film.cast ? (
                  <View style={md.infoRow}>
                    <Ionicons name="people-outline" size={15} color={COLORS.sub} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={md.infoLabel}>Cast</Text>
                      <Text style={md.infoVal}>{film.cast}</Text>
                    </View>
                  </View>
                ) : null}

                {/* Synopsis */}
                {film.plot ? (
                  <View style={md.plotBox}>
                    <Text style={md.plotLabel}>Synopsis</Text>
                    <Text style={md.plotTxt}>{film.plot}</Text>
                  </View>
                ) : null}

                {/* Already in diary / watchlist badges */}
                {(isLogged || isWatchlisted) && (
                  <View style={md.badgeRow}>
                    {isLogged && (
                      <View style={[md.statusBadge, { backgroundColor: COLORS.greenDim, borderColor: COLORS.green + '44' }]}>
                        <Ionicons name="checkmark-circle" size={14} color={COLORS.green} />
                        <Text style={[md.statusTxt, { color: COLORS.green }]}>In your diary</Text>
                      </View>
                    )}
                    {isWatchlisted && (
                      <View style={[md.statusBadge, { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold + '44' }]}>
                        <Ionicons name="bookmark" size={14} color={COLORS.gold} />
                        <Text style={[md.statusTxt, { color: COLORS.gold }]}>On watchlist</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* CTA buttons */}
                <TouchableOpacity style={md.btnPrimary} onPress={onLog} activeOpacity={0.8}>
                  <Ionicons name="journal-outline" size={18} color={COLORS.bg} />
                  <Text style={md.btnPrimaryTxt}>{isLogged ? 'Log Again' : 'Log This Film'}</Text>
                </TouchableOpacity>

                {!isWatchlisted && (
                  <TouchableOpacity style={md.btnOutline} onPress={onWatchlist} activeOpacity={0.8}>
                    <Ionicons name="bookmark-outline" size={18} color={COLORS.gold} />
                    <Text style={md.btnOutlineTxt}>Save to Watchlist</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={md.btnClose} onPress={onClose}>
                  <Text style={md.btnCloseTxt}>Close</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// ─── Film Card ─────────────────────────────────────────────────────────────────
function FilmCard({ film, onPress, isLogged, isWatchlisted }) {
  const gc = GENRE_COLORS[film.genre] || COLORS.gold;
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.8}>
      {/* Left: poster or colour swatch */}
      {film.poster
        ? <Image source={{ uri: film.poster }} style={s.cardPoster} />
        : <View style={[s.cardPosterBox, { backgroundColor: gc }]}>
            <Ionicons name="film-outline" size={22} color="#fff" />
          </View>
      }
      {/* Right: info */}
      <View style={s.cardBody}>
        <Text style={s.cardTitle} numberOfLines={2}>{film.title}</Text>
        <Text style={s.cardMeta}>{film.year || '—'}{film.genre ? ` · ${film.genre}` : ''}</Text>
        {film.director ? <Text style={s.cardDirector} numberOfLines={1}>Dir. {film.director}</Text> : null}
        {film.imdbRating
          ? <Text style={s.cardImdb}>⭐ {film.imdbRating} IMDb</Text>
          : null
        }
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          {isLogged     && <View style={s.badge}><Ionicons name="checkmark-circle" size={11} color={COLORS.green} /><Text style={[s.badgeTxt,{color:COLORS.green}]}> Logged</Text></View>}
          {isWatchlisted && <View style={[s.badge,{marginLeft:6}]}><Ionicons name="bookmark" size={11} color={COLORS.gold} /><Text style={[s.badgeTxt,{color:COLORS.gold}]}> Saved</Text></View>}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.muted} style={{ alignSelf: 'center' }} />
    </TouchableOpacity>
  );
}

// ─── Main Screen ───────────────────────────────────────────────────────────────
export default function DiscoverScreen({ navigation }) {
  const [query, setQuery]           = useState('');
  const [genre, setGenre]           = useState('All');
  const [omdbResults, setOmdb]      = useState([]);
  const [omdbLoading, setOmdbLoad]  = useState(false);
  const [loggedIds, setLoggedIds]   = useState(new Set());
  const [watchedIds, setWatchedIds] = useState(new Set());

  // Modal state
  const [detailFilm, setDetailFilm]     = useState(null);
  const [detailLoading, setDetailLoad]  = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const debounce = useRef(null);

  useFocusEffect(useCallback(() => {
    getDiary().then(d => setLoggedIds(new Set(d.map(e => e.film?.id || e.film?.imdbID).filter(Boolean))));
    getWatchlist().then(w => setWatchedIds(new Set(w.map(i => i.film?.id || i.film?.imdbID).filter(Boolean))));
  }, []));

  const handleSearch = text => {
    setQuery(text);
    setGenre('All');
    clearTimeout(debounce.current);
    if (text.length >= 2) {
      setOmdbLoad(true);
      debounce.current = setTimeout(async () => {
        const r = await searchOMDB(text);
        setOmdb(r);
        setOmdbLoad(false);
      }, 600);
    } else {
      setOmdb([]);
      setOmdbLoad(false);
    }
  };

  const openDetail = async film => {
    setDetailFilm(film);
    setModalVisible(true);
    // If OMDB film, fetch full details
    if (film.fromOMDB && film.imdbID && !film.plot) {
      setDetailLoad(true);
      const detail = await fetchOMDBDetails(film.imdbID);
      if (detail) setDetailFilm(detail);
      setDetailLoad(false);
    }
  };

  const handleLog = () => {
    setModalVisible(false);
    setTimeout(() => navigation.navigate('AddEntry', { entry: { film: detailFilm } }), 300);
  };

  const handleWatchlist = async () => {
    if (!detailFilm) return;
    const item = { id: `wl_${Date.now()}`, film: detailFilm, priority: 'Normal', notes: '', addedAt: Date.now() };
    const result = await addToWatchlist(item);
    if (!result?.error) {
      setWatchedIds(prev => new Set([...prev, detailFilm.id || detailFilm.imdbID]));
    }
    setModalVisible(false);
  };

  // Filtered local catalog
  const localFilms = FILMS.filter(f => {
    const matchGenre = genre === 'All' || f.genre === genre;
    const matchQuery = !query || f.title.toLowerCase().includes(query.toLowerCase()) || f.director.toLowerCase().includes(query.toLowerCase());
    return matchGenre && matchQuery;
  });

  const showingOmdb = query.length >= 2;

  const isLogged     = f => loggedIds.has(f.id) || loggedIds.has(f.imdbID);
  const isWatchlisted = f => watchedIds.has(f.id) || watchedIds.has(f.imdbID);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <FilmDetailModal
        visible={modalVisible}
        film={detailFilm}
        loading={detailLoading}
        onClose={() => setModalVisible(false)}
        onLog={handleLog}
        onWatchlist={handleWatchlist}
        isLogged={detailFilm ? isLogged(detailFilm) : false}
        isWatchlisted={detailFilm ? isWatchlisted(detailFilm) : false}
      />

      {/* Header */}
      <View style={s.header}>
        <Text style={s.heading}>Discover</Text>
      </View>

      {/* Search bar */}
      <View style={s.searchWrap}>
        <Ionicons name="search-outline" size={16} color={COLORS.sub} style={{ marginRight: 8 }} />
        <TextInput
          style={s.searchInput}
          placeholder="Search any film — live from OMDB…"
          placeholderTextColor={COLORS.sub}
          value={query}
          onChangeText={handleSearch}
          returnKeyType="search"
        />
        {omdbLoading
          ? <ActivityIndicator size="small" color={COLORS.gold} />
          : query.length > 0
            ? <TouchableOpacity onPress={() => { setQuery(''); setOmdb([]); }}>
                <Ionicons name="close-circle" size={16} color={COLORS.sub} />
              </TouchableOpacity>
            : null
        }
      </View>

      {/* Genre filter (hidden when searching) */}
      {!showingOmdb && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 44 }}
         contentContainerStyle={{ paddingLeft: 16, paddingRight: 60, paddingBottom: 8 }}>
          {GENRES.map(g => {
            const on = genre === g;
            const gc = GENRE_COLORS[g];
            return (
              <TouchableOpacity key={g}
                style={[s.genreChip, on && { borderColor: gc || COLORS.gold, backgroundColor: (gc || COLORS.gold) + '20' }]}
                onPress={() => setGenre(g)}>
                <Text style={[s.genreChipTxt, on && { color: gc || COLORS.gold, fontWeight: '700' }]}>{g}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Results */}
      {showingOmdb ? (
        <FlatList
          data={omdbResults}
          keyExtractor={f => f.imdbID || f.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 8 }}
          ListHeaderComponent={
            omdbResults.length > 0
              ? <Text style={s.sectionLabel}>OMDB results for "{query}"</Text>
              : !omdbLoading
                ? <View style={s.noResults}>
                    <Ionicons name="search-outline" size={36} color={COLORS.muted} />
                    <Text style={s.noResultsTxt}>No OMDB results. Try a different title.</Text>
                  </View>
                : null
          }
          renderItem={({ item }) => (
            <FilmCard
              film={item}
              onPress={() => openDetail(item)}
              isLogged={isLogged(item)}
              isWatchlisted={isWatchlisted(item)}
            />
          )}
        />
      ) : (
        <FlatList
          data={localFilms}
          keyExtractor={f => f.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 8 }}
          ListHeaderComponent={
            <Text style={s.sectionLabel}>
              {genre === 'All' ? `All ${localFilms.length} films in catalog` : `${localFilms.length} ${genre} films`}
            </Text>
          }
          ListEmptyComponent={
            <View style={s.noResults}>
              <Text style={s.noResultsTxt}>No films found in this genre.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <FilmCard
              film={item}
              onPress={() => openDetail(item)}
              isLogged={isLogged(item)}
              isWatchlisted={isWatchlisted(item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10 },
  heading: { fontSize: 26, fontWeight: 'bold', color: COLORS.text },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 12,
    marginHorizontal: 16, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  genreChip: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7, marginRight: 8,
  },
  genreChipTxt: { fontSize: 12, color: COLORS.sub },
  sectionLabel: { fontSize: 12, color: COLORS.sub, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.6 },
  card: {
    flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 12,
    marginBottom: 10, overflow: 'hidden', alignItems: 'flex-start', padding: 12,
  },
  cardPoster: { width: 56, height: 80, borderRadius: 6 },
  cardPosterBox: { width: 56, height: 80, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  cardBody: { flex: 1, marginLeft: 12, marginRight: 6 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, lineHeight: 20 },
  cardMeta: { fontSize: 12, color: COLORS.sub, marginTop: 3 },
  cardDirector: { fontSize: 11, color: COLORS.mutedText, marginTop: 2 },
  cardImdb: { fontSize: 12, color: COLORS.gold, marginTop: 3, fontWeight: '600' },
  badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card2, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3 },
  badgeTxt: { fontSize: 10, fontWeight: '600' },
  noResults: { alignItems: 'center', paddingTop: 50 },
  noResultsTxt: { fontSize: 14, color: COLORS.sub, marginTop: 12, textAlign: 'center' },
});

const md = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  handle: { width: 40, height: 4, backgroundColor: COLORS.muted, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  loadingBox: { padding: 60, alignItems: 'center' },
  loadingTxt: { color: COLORS.sub, marginTop: 16, fontSize: 14 },
  heroBanner: { flexDirection: 'row', padding: 20, alignItems: 'flex-start' },
  poster: { width: 90, height: 132, borderRadius: 10 },
  posterPlaceholder: { width: 90, height: 132, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  heroInfo: { flex: 1, marginLeft: 16 },
  heroTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.text, lineHeight: 26 },
  heroYear: { fontSize: 14, color: COLORS.sub, marginTop: 4 },
  genrePill: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start', marginTop: 8 },
  genrePillTxt: { fontSize: 12, fontWeight: '600' },
  imdbRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8 },
  imdbStar: { fontSize: 14 },
  imdbVal: { fontSize: 20, fontWeight: 'bold', color: COLORS.gold, marginLeft: 4 },
  imdbLabel: { fontSize: 12, color: COLORS.sub },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  metaTxt: { fontSize: 12, color: COLORS.sub },
  body: { paddingHorizontal: 20, paddingTop: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  infoLabel: { fontSize: 10, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 2 },
  infoVal: { fontSize: 13, color: COLORS.text, lineHeight: 19 },
  plotBox: { backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 16 },
  plotLabel: { fontSize: 10, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 },
  plotTxt: { fontSize: 13, color: COLORS.sub, lineHeight: 21 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, marginRight: 8, marginBottom: 8 },
  statusTxt: { fontSize: 12, fontWeight: '600', marginLeft: 4 },
  btnPrimary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gold, borderRadius: 14, paddingVertical: 15, marginBottom: 10 },
  btnPrimaryTxt: { color: COLORS.bg, fontWeight: 'bold', fontSize: 15, marginLeft: 8 },
  btnOutline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.gold, borderRadius: 14, paddingVertical: 13, marginBottom: 10 },
  btnOutlineTxt: { color: COLORS.gold, fontWeight: '700', fontSize: 15, marginLeft: 8 },
  btnClose: { alignItems: 'center', paddingVertical: 12, marginBottom: 6 },
  btnCloseTxt: { fontSize: 14, color: COLORS.sub },
});
