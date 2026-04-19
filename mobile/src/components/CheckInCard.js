/**
 * CheckInCard Component
 * Card displaying a user's check-in with cheer functionality
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import Card from './Card';
import Avatar from './Avatar';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const CheckInCard = ({ checkin, onCheer, onUserPress }) => {
  const { user, goal_room, value, note, photo, cheer_count, has_cheered, created_at } = checkin;
  
  const timeAgo = formatDistanceToNow(new Date(created_at), { addSuffix: true });

  return (
    <Card style={styles.card}>
      {/* Header */}
      <TouchableOpacity style={styles.header} onPress={() => onUserPress?.(user)}>
        <Avatar source={user.avatar} name={user.username} size={44} />
        <View style={styles.headerText}>
          <Text style={styles.username}>{user.username}</Text>
          <Text style={styles.timeAgo}>{timeAgo}</Text>
        </View>
        <View style={styles.goalBadge}>
          <Text style={styles.goalEmoji}>{goal_room.emoji}</Text>
        </View>
      </TouchableOpacity>

      {/* Progress */}
      <View style={styles.progressBox}>
        <Text style={styles.progressValue}>+{value}</Text>
        <Text style={styles.progressUnit}>{goal_room.unit}</Text>
      </View>

      {/* Note */}
      {note ? (
        <Text style={styles.note}>{note}</Text>
      ) : null}

      {/* Photo */}
      {photo && (
        <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
      )}

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.cheerButton, has_cheered && styles.cheerButtonActive]}
          onPress={() => onCheer?.(checkin)}
        >
          <Text style={styles.cheerEmoji}>👏</Text>
          <Text style={[styles.cheerCount, has_cheered && styles.cheerCountActive]}>
            {cheer_count || ''}
          </Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  username: {
    ...typography.label,
    color: colors.textPrimary,
  },
  timeAgo: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  goalBadge: {
    backgroundColor: colors.gray100,
    padding: spacing.xs,
    borderRadius: borderRadius.md,
  },
  goalEmoji: {
    fontSize: 20,
  },
  progressBox: {
    backgroundColor: colors.primary + '10',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  progressValue: {
    ...typography.h2,
    color: colors.primary,
    marginRight: spacing.xs,
  },
  progressUnit: {
    ...typography.body,
    color: colors.primary,
  },
  note: {
    ...typography.body,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  cheerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.gray100,
  },
  cheerButtonActive: {
    backgroundColor: colors.secondary + '20',
  },
  cheerEmoji: {
    fontSize: 18,
  },
  cheerCount: {
    ...typography.label,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
  cheerCountActive: {
    color: colors.secondary,
  },
});

export default CheckInCard;
