import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getDiary, deleteEntry } from '../utils/storage';
import { COLORS, GENRE_COLORS, STATUS_COLORS, DIMENSIONS } from '../utils/theme';
import StarRating from '../components/StarRating';

export default function EntryDetailScreen({ navigation, route }) {
  const [entry, setEntry] = useState(route.params?.entry);

  // Re-fetch in case it was edited
  useFocusEffect(
    useCallback(() => {
      if (!entry?.id) return;
      getDiary().then(all => {
        const fresh = all.find(e => e.id === entry.id);
        if (fresh) setEntry(fresh);
      });
    }, [entry?.id])
  );

  if (!entry) return null;

  const { film, overallRating, ratings, moodTags, notes, watchStatus,
          venue, companions, dateWatched, rewatch, recommend, favourite } = entry;

  const handleDelete = () => {
    Alert.alert('Delete Entry', `Remove "${film?.title}" from your diary?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteEntry(entry.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const handleEdit = () => {
    navigation.navigate('AddEntry', { entry });
  };

  const genreColor = GENRE_COLORS[film?.genre] || COLORS.gold;
  const statusColor = STATUS_COLORS[watchStatus] || COLORS.gold;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="chevron-back" size={26} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{film?.title}</Text>
          {film?.year && <Text style={styles.headerYear}>{film.year}</Text>}
        </View>
        <TouchableOpacity onPress={handleEdit} style={styles.editBtn}>
          <Ionicons name="pencil-outline" size={20} color={COLORS.gold} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Genre / Status / Favourite Banner */}
        <View style={[styles.banner, { borderLeftColor: genreColor }]}>
          <View style={styles.bannerLeft}>
            <View style={[styles.genrePill, { backgroundColor: genreColor + '22', borderColor: genreColor + '66' }]}>
              <Text style={[styles.genrePillText, { color: genreColor }]}>{film?.genre}</Text>
            </View>
            {watchStatus && (
              <View style={[styles.statusPill, { backgroundColor: statusColor + '22', borderColor: statusColor + '66' }]}>
                <Text style={[styles.statusPillText, { color: statusColor }]}>{watchStatus}</Text>
              </View>
            )}
          </View>
          {favourite && <Ionicons name="heart" size={20} color={COLORS.red} />}
        </View>

        {/* Overall Rating */}
        {overallRating > 0 && (
          <View style={styles.ratingHero}>
            <Text style={styles.ratingNum}>{overallRating.toFixed(1)}</Text>
            <Text style={styles.ratingOf}>/5</Text>
            <Text style={styles.ratingLabel}>Overall</Text>
          </View>
        )}

        {/* Film Info */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Film Info</Text>
          {film?.director && <InfoRow icon="person-outline" text={`Dir. ${film.director}`} />}
          {film?.cast && <InfoRow icon="people-outline" text={film.cast} />}
          {film?.runtime && <InfoRow icon="time-outline" text={film.runtime} />}
          {film?.plot && (
            <View style={styles.plotWrap}>
              <Text style={styles.plot}>{film.plot}</Text>
            </View>
          )}
        </View>

        {/* Watch Context */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Watch Context</Text>
          {dateWatched && <InfoRow icon="calendar-outline" text={`Watched: ${dateWatched}`} />}
          {venue && <InfoRow icon="tv-outline" text={venue} />}
          {companions && <InfoRow icon="people-circle-outline" text={companions} />}
        </View>

        {/* Dimension Ratings */}
        {ratings && Object.values(ratings).some(v => v > 0) && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Dimension Ratings</Text>
            {DIMENSIONS.map(dim => (
              ratings[dim] > 0 ? (
                <View key={dim} style={styles.dimRow}>
                  <Text style={styles.dimLabel}>{dim}</Text>
                  <StarRating value={ratings[dim]} size={18} readonly />
                </View>
              ) : null
            ))}
          </View>
        )}

        {/* Mood Tags */}
        {moodTags?.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>How it felt</Text>
            <View style={styles.tagsWrap}>
              {moodTags.map(tag => (
                <View key={tag} style={styles.moodTag}>
                  <Text style={styles.moodTagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Notes */}
        {notes?.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Personal Notes</Text>
            <Text style={styles.notesText}>{notes}</Text>
          </View>
        )}

        {/* Verdicts */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Quick Verdicts</Text>
          <View style={styles.verdictRow}>
            <VerdictBadge
              icon="repeat-outline"
              label="Rewatch"
              value={rewatch}
              yes="Would rewatch"
              no="Wouldn't rewatch"
            />
            <VerdictBadge
              icon="share-social-outline"
              label="Recommend"
              value={recommend !== false}
              yes="Would recommend"
              no="Wouldn't recommend"
            />
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.editBtnFull} onPress={handleEdit} activeOpacity={0.8}>
            <Ionicons name="pencil-outline" size={18} color={COLORS.bg} />
            <Text style={styles.editBtnText}>Edit Entry</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtnFull} onPress={handleDelete} activeOpacity={0.8}>
            <Ionicons name="trash-outline" size={18} color={COLORS.red} />
            <Text style={styles.deleteBtnText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ icon, text }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={15} color={COLORS.sub} style={{ marginRight: 8 }} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

function VerdictBadge({ icon, label, value, yes, no }) {
  return (
    <View style={[styles.verdict, { borderColor: value ? COLORS.green + '66' : COLORS.border }]}>
      <Ionicons
        name={icon}
        size={18}
        color={value ? COLORS.green : COLORS.sub}
        style={{ marginBottom: 6 }}
      />
      <Text style={[styles.verdictVal, { color: value ? COLORS.green : COLORS.sub }]}>
        {value ? yes : no}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 4 },
  headerCenter: { flex: 1, marginHorizontal: 10 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  headerYear: { fontSize: 12, color: COLORS.sub, marginTop: 1 },
  editBtn: { padding: 6 },
  scroll: { flex: 1, paddingHorizontal: 16 },
  banner: {
    flexDirection: 'row', alignItems: 'center',
    borderLeftWidth: 3, paddingLeft: 12, paddingVertical: 12,
    marginTop: 16, marginBottom: 4,
    justifyContent: 'space-between',
  },
  bannerLeft: { flexDirection: 'row' },
  genrePill: {
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4, marginRight: 8,
  },
  genrePillText: { fontSize: 12, fontWeight: '600' },
  statusPill: {
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  statusPillText: { fontSize: 12, fontWeight: '600' },
  ratingHero: {
    flexDirection: 'row', alignItems: 'baseline',
    paddingVertical: 16, paddingHorizontal: 4,
  },
  ratingNum: { fontSize: 52, fontWeight: 'bold', color: COLORS.gold },
  ratingOf: { fontSize: 22, color: COLORS.sub, marginLeft: 2 },
  ratingLabel: { fontSize: 14, color: COLORS.sub, marginLeft: 10, alignSelf: 'flex-end', marginBottom: 8 },
  card: {
    backgroundColor: COLORS.card, borderRadius: 14,
    padding: 16, marginTop: 12,
  },
  cardLabel: {
    fontSize: 11, color: COLORS.sub, textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 12,
  },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  infoText: { fontSize: 14, color: COLORS.text, flex: 1, lineHeight: 20 },
  plotWrap: { marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  plot: { fontSize: 13, color: COLORS.sub, lineHeight: 20 },
  dimRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  dimLabel: { fontSize: 14, color: COLORS.text },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  moodTag: {
    backgroundColor: COLORS.goldDim, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    marginRight: 8, marginBottom: 8,
  },
  moodTagText: { fontSize: 12, color: COLORS.gold, fontWeight: '600' },
  notesText: { fontSize: 14, color: COLORS.sub, lineHeight: 22 },
  verdictRow: { flexDirection: 'row' },
  verdict: {
    flex: 1, backgroundColor: COLORS.card2, borderRadius: 10,
    padding: 12, alignItems: 'center', marginRight: 8,
    borderWidth: 1,
  },
  verdictVal: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  actionsRow: { flexDirection: 'row', marginTop: 20 },
  editBtnFull: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.gold, borderRadius: 12, paddingVertical: 14,
    marginRight: 10,
  },
  editBtnText: { color: COLORS.bg, fontWeight: 'bold', fontSize: 15, marginLeft: 6 },
  deleteBtnFull: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.redDim, borderRadius: 12, paddingVertical: 14,
    borderWidth: 1, borderColor: COLORS.red + '44',
  },
  deleteBtnText: { color: COLORS.red, fontWeight: 'bold', fontSize: 15, marginLeft: 6 },
});
