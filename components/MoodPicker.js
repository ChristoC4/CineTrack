import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, MOOD_TAGS } from '../utils/theme';

export default function MoodPicker({ selected = [], onChange }) {
  const toggle = tag =>
    onChange(
      selected.includes(tag) ? selected.filter(t => t !== tag) : [...selected, tag]
    );

  return (
    <View style={styles.wrap}>
      {MOOD_TAGS.map(tag => {
        const active = selected.includes(tag);
        return (
          <TouchableOpacity
            key={tag}
            style={[styles.chip, active && styles.chipOn]}
            onPress={() => toggle(tag)}
            activeOpacity={0.7}
          >
            <Text style={[styles.text, active && styles.textOn]}>{tag}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  chipOn: {
    backgroundColor: COLORS.goldDim,
    borderColor: COLORS.gold,
  },
  text: { color: COLORS.sub, fontSize: 12 },
  textOn: { color: COLORS.gold, fontWeight: '600' },
});
