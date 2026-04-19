/**
 * Avatar Component
 * User profile image with fallback
 */
import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { colors, borderRadius } from '../utils/theme';

const Avatar = ({ source, name, size = 40, style }) => {
  const initials = name
    ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const containerStyle = [
    styles.container,
    { width: size, height: size, borderRadius: size / 2 },
    style,
  ];

  if (source) {
    return (
      <Image
        source={typeof source === 'string' ? { uri: source } : source}
        style={containerStyle}
      />
    );
  }

  return (
    <View style={[containerStyle, styles.fallback]}>
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
        {initials}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.gray200,
  },
  fallback: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.white,
    fontWeight: '600',
  },
});

export default Avatar;
