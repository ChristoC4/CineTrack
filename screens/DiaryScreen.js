import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, ScrollView, Animated, PanResponder, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getDiary, deleteEntry } from '../utils/storage';
import { COLORS, GENRE_COLORS, STATUS_COLORS, WATCH_STATUSES } from '../utils/theme';

const FILTERS = ['All', 'Favourites', ...WATCH_STATUSES];
const SORTS = [
  { key: 'date', label: 'Date' },
  { key: 'rating', label: 'Rating' },
  { key: 'title', label: 'Title' },
  { key: 'year', label: 'Year' },
];

// Swipeable row with reveal-delete via PanResponder
function SwipeableRow({ onDelete, onPress, children }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const deleteVisible = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8,
      onPanResponderMove: (_, { dx }) => {
        if (dx < 0) translateX.setValue(Math.max(dx, -80));
        if (dx > 0 && deleteVisible.current) translateX.setValue(Math.min(dx - 80, 0));
      },
      onPanResponderRelease: (_, { dx }) => {
        if (dx < -40) {
          Animated.spring(translateX, { toValue: -80, useNativeDriver: true }).start();
          deleteVisible.current = true;
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
          deleteVisible.current = false;
        }
      },
    })
  ).current;

  const handleDeletePress = () => {
    Alert.alert('Delete Entry', 'Remove this entry from your diary?', [
      { text: 'Cancel', style: 'cancel', onPress: () => {
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        deleteVisible.current = false;
      }},
      { text: 'Delete', style: 'destructive', onPress: () => {
        Animated.timing(translateX, { toValue: -400, duration: 220, useNativeDriver: true }).start(onDelete);
      }},
    ]);
  };

  return (
    <View style={{ overflow: 'hidden', marginBottom: 10 }}>
      <View style={styles.deleteBack}>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeletePress}>
          <Ionicons name="trash-outline" size={20} color="#fff" />
          <Text style={styles.deleteTxt}>Delete</Text>
        </TouchableOpacity>
      </View>
      <Animated.View style={{ transform: [{ translateX }] }} {...panResponder.panHandlers}>
        <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
          {children}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

export default function DiaryScreen({ navigation }) {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [activeSort, setActiveSort] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getDiary().then(setEntries);
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    const data = await getDiary();
    setEntries(data);
    setRefreshing(false);
  };

  const handleDelete = async id => {
    const updated = await deleteEntry(id);
    if (updated) setEntries(updated);
  };

  // Filter
  let filtered = entries.filter(e => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      e.film?.title?.toLowerCase().includes(q) ||
      e.film?.genre?.toLowerCase().includes(q) ||
      e.film?.director?.toLowerCase().includes(q) ||
      e.notes?.toLowerCase().includes(q);

    const matchFilter =
      activeFilter === 'All' ||
      (activeFilter === 'Favourites' && e.favourite) ||
      e.watchStatus === activeFilter;

    return matchSearch && matchFilter;
  });

  // Sort
  filtered = [...filtered].sort((a, b) => {
    let cmp = 0;
    if (activeSort === 'date') cmp = (b.createdAt || 0) - (a.createdAt || 0);
    else if (activeSort === 'rating') cmp = (b.overallRating || 0) - (a.overallRating || 0);
    else if (activeSort === 'title') cmp = (a.film?.title || '').localeCompare(b.film?.title || '');
    else if (activeSort === 'year') cmp = (b.film?.year || 0) - (a.film?.year || 0);
    return sortAsc ? -cmp : cmp;
  });

  const toggleSort = key => {
    if (activeSort === key) setSortAsc(s => !s);
    else { setActiveSort(key); setSortAsc(false); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>My Diary</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddEntry')}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={22} color={COLORS.bg} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={16} color={COLORS.sub} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search title, genre, director…"
          placeholderTextColor={COLORS.sub}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={COLORS.sub} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}
       contentContainerStyle={{ paddingLeft: 16, paddingRight: 60, paddingBottom: 10 }}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, activeFilter === f && styles.filterChipOn]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextOn]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Sort row */}
      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>Sort:</Text>
        {SORTS.map(s => (
          <TouchableOpacity
            key={s.key}
            style={[styles.sortBtn, activeSort === s.key && styles.sortBtnOn]}
            onPress={() => toggleSort(s.key)}
          >
            <Text style={[styles.sortText, activeSort === s.key && styles.sortTextOn]}>
              {s.label}
              {activeSort === s.key ? (sortAsc ? ' ↑' : ' ↓') : ''}
            </Text>
          </TouchableOpacity>
        ))}
        <Text style={styles.countText}>{filtered.length} film{filtered.length !== 1 ? 's' : ''}</Text>
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 4 }}
        onRefresh={onRefresh}
        refreshing={refreshing}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="journal-outline" size={48} color={COLORS.muted} />
            <Text style={styles.emptyTitle}>
              {search || activeFilter !== 'All' ? 'No matches found' : 'Your diary is empty'}
            </Text>
            <Text style={styles.emptyText}>
              {search || activeFilter !== 'All'
                ? 'Try a different search or filter'
                : 'Tap + to log your first film'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <SwipeableRow
            onDelete={() => handleDelete(item.id)}
            onPress={() => navigation.navigate('EntryDetail', { entry: item })}
          >
            <View style={styles.card}>
              <View
                style={[
                  styles.genreBar,
                  { backgroundColor: GENRE_COLORS[item.film?.genre] || COLORS.gold },
                ]}
              />
              <View style={styles.cardBody}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.film?.title}
                  </Text>
                  {item.favourite && (
                    <Ionicons name="heart" size={14} color={COLORS.red} style={{ marginLeft: 6 }} />
                  )}
                </View>
                <Text style={styles.cardMeta}>
                  {item.film?.year} · {item.film?.genre} · {item.venue}
                </Text>
                <View style={styles.cardBottom}>
                  {item.watchStatus && (
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: (STATUS_COLORS[item.watchStatus] || COLORS.gold) + '22' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: STATUS_COLORS[item.watchStatus] || COLORS.gold },
                        ]}
                      >
                        {item.watchStatus}
                      </Text>
                    </View>
                  )}
                  {item.moodTags?.slice(0, 2).map(tag => (
                    <View key={tag} style={styles.moodBadge}>
                      <Text style={styles.moodText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.cardRating}>
                  {item.overallRating > 0 ? `★ ${item.overallRating.toFixed(1)}` : '—'}
                </Text>
                {item.rewatch && (
                  <Ionicons name="repeat" size={12} color={COLORS.green} style={{ marginTop: 4 }} />
                )}
              </View>
            </View>
          </SwipeableRow>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12,
  },
  heading: { fontSize: 26, fontWeight: 'bold', color: COLORS.text },
  addBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: COLORS.gold, justifyContent: 'center', alignItems: 'center',
  },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 12,
    marginHorizontal: 16, paddingHorizontal: 12, paddingVertical: 10,
    marginBottom: 6,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  filterBar: { marginBottom: 2, maxHeight: 44 },
  filterChip: {
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
    marginRight: 8,
  },
  filterChipOn: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  filterText: { fontSize: 13, color: COLORS.sub },
  filterTextOn: { color: COLORS.gold, fontWeight: '600' },
  sortRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 6, marginBottom: 4,
  },
  sortLabel: { fontSize: 12, color: COLORS.sub, marginRight: 8 },
  sortBtn: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1, borderColor: 'transparent',
    marginRight: 4,
  },
  sortBtnOn: { borderColor: COLORS.gold, backgroundColor: COLORS.goldDim },
  sortText: { fontSize: 12, color: COLORS.sub },
  sortTextOn: { color: COLORS.gold, fontWeight: '600' },
  countText: { marginLeft: 'auto', fontSize: 12, color: COLORS.sub },
  card: {
    flexDirection: 'row', backgroundColor: COLORS.card,
    borderRadius: 12, overflow: 'hidden',
  },
  genreBar: { width: 4 },
  cardBody: { flex: 1, padding: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, flex: 1 },
  cardMeta: { fontSize: 12, color: COLORS.sub, marginBottom: 7 },
  cardBottom: { flexDirection: 'row', flexWrap: 'wrap' },
  statusBadge: {
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
    marginRight: 6, marginBottom: 2,
  },
  statusText: { fontSize: 11, fontWeight: '600' },
  moodBadge: {
    backgroundColor: COLORS.card2, borderRadius: 6,
    paddingHorizontal: 7, paddingVertical: 3,
    marginRight: 5, marginBottom: 2,
  },
  moodText: { fontSize: 10, color: COLORS.sub },
  cardRight: { padding: 12, alignItems: 'center', justifyContent: 'center', minWidth: 52 },
  cardRating: { fontSize: 14, fontWeight: '700', color: COLORS.gold },
  deleteBack: {
    position: 'absolute', right: 0, top: 0, bottom: 0,
    width: 80, backgroundColor: COLORS.red,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  deleteBtn: { alignItems: 'center' },
  deleteTxt: { color: '#fff', fontSize: 11, marginTop: 3, fontWeight: '600' },
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: COLORS.text, marginTop: 16, marginBottom: 6 },
  emptyText: { fontSize: 13, color: COLORS.sub, textAlign: 'center' },
});
