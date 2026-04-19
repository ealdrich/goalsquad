/**
 * GoalCard Component
 * Card displaying goal room summary
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Card from './Card';
import ProgressBar from './ProgressBar';
import Avatar from './Avatar';
import { colors, spacing, typography } from '../utils/theme';

const GoalCard = ({ goal, onPress }) => {
  const myProgress = goal.my_progress;
  const progressPercent = myProgress?.progress_percentage || 0;
  
  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.emoji}>{goal.emoji}</Text>
        <View style={styles.headerText}>
          <Text style={styles.title} numberOfLines={1}>{goal.title}</Text>
          <Text style={styles.meta}>
            {goal.target_value} {goal.unit} • {goal.days_remaining} days left
          </Text>
        </View>
      </View>

      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>
            {myProgress?.total_progress || 0} / {goal.target_value} {goal.unit}
          </Text>
          <Text style={styles.progressPercent}>{Math.round(progressPercent)}%</Text>
        </View>
        <ProgressBar
          progress={progressPercent}
          height={8}
          color={progressPercent >= 100 ? colors.success : colors.primary}
        />
      </View>

      <View style={styles.footer}>
        <View style={styles.members}>
          {/* Member avatars would go here */}
          <Text style={styles.memberCount}>
            👥 {goal.member_count} {goal.member_count === 1 ? 'member' : 'members'}
          </Text>
        </View>
        
        {myProgress?.current_streak > 0 && (
          <View style={styles.streak}>
            <Text style={styles.streakText}>
              🔥 {myProgress.current_streak} day streak
            </Text>
          </View>
        )}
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
  emoji: {
    fontSize: 40,
    marginRight: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  meta: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  progressSection: {
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  progressText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  progressPercent: {
    ...typography.label,
    color: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  members: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberCount: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  streak: {
    backgroundColor: colors.secondary + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: spacing.sm,
  },
  streakText: {
    ...typography.labelSmall,
    color: colors.secondary,
  },
});

export default GoalCard;
