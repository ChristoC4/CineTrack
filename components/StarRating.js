import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';

export default function StarRating({ value = 0, onChange, size = 26, readonly = false }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map(star => (
        <TouchableOpacity
          key={star}
          onPress={() => {
            if (!readonly && onChange) {
              onChange(star === value ? 0 : star);
            }
          }}
          disabled={readonly}
          activeOpacity={readonly ? 1 : 0.6}
          style={{ marginRight: 3 }}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        >
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={size}
            color={star <= value ? COLORS.gold : COLORS.muted}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}
