/**
 * Goal Detail Screen
 * Shows goal info, leaderboard, check-in form, and activity feed
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Card, Avatar, ProgressBar, Button, CheckInCard } from '../../components';
import { goalsAPI, checkinsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../utils/theme';

const GoalDetailScreen = ({ route, navigation }) => {
  const { goalId } = route.params;
  const { user } = useAuth();
  const [goal, setGoal] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [checkinValue, setCheckinValue] = useState('');
  const [checkinNote, setCheckinNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('leaderboard');

  const fetchData = async () => {
    try {
      const [goalRes, leaderboardRes, feedRes] = await Promise.all([
        goalsAPI.get(goalId),
        goalsAPI.leaderboard(goalId),
        goalsAPI.feed(goalId),
      ]);
      setGoal(goalRes.data);
      setLeaderboard(leaderboardRes.data);
      setFeed(feedRes.data);
    } catch (error) {
      console.error('Failed to fetch goal data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [goalId]);

  const handleCheckin = async () => {
    const value = parseFloat(checkinValue);
    if (isNaN(value) || value <= 0) {
      Alert.alert('Invalid Value', 'Please enter a valid number');
      return;
    }

    setSubmitting(true);
    try {
      await checkinsAPI.create({
        goal_room_id: goalId,
        value,
        note: checkinNote.trim(),
      });
      setShowCheckinModal(false);
      setCheckinValue('');
      setCheckinNote('');
      fetchData(); // Refresh data
    } catch (error) {
      Alert.alert('Error', 'Failed to submit check-in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheer = async (checkin) => {
    try {
      if (checkin.has_cheered) {
        await checkinsAPI.uncheer(checkin.id);
      } else {
        await checkinsAPI.cheer(checkin.id);
      }
      fetchData();
    } catch (error) {
      console.error('Failed to cheer:', error);
    }
  };

  if (loading || !goal) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </SafeAreaView>
    );
  }

  const myProgress = goal.my_progress;
  const myRank = leaderboard.findIndex(m => m.user.id === user?.id) + 1;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Goal Header */}
        <Card style={styles.headerCard}>
          <View style={styles.goalHeader}>
            <Text style={styles.emoji}>{goal.emoji}</Text>
            <View style={styles.goalInfo}>
              <Text style={styles.title}>{goal.title}</Text>
              <Text style={styles.target}>
                {goal.target_value} {goal.unit} by {goal.end_date}
              </Text>
            </View>
          </View>

          {goal.description && (
            <Text style={styles.description}>{goal.description}</Text>
          )}

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{goal.member_count}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{goal.days_remaining}</Text>
              <Text style={styles.statLabel}>Days Left</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>#{myRank || '-'}</Text>
              <Text style={styles.statLabel}>Your Rank</Text>
            </View>
          </View>
        </Card>

        {/* My Progress */}
        {myProgress && (
          <Card style={styles.progressCard}>
            <Text style={styles.sectionTitle}>Your Progress</Text>
            <View style={styles.progressHeader}>
              <Text style={styles.progressValue}>
                {myProgress.total_progress} / {goal.target_value} {goal.unit}
              </Text>
              <Text style={styles.progressPercent}>
                {Math.round(myProgress.progress_percentage)}%
              </Text>
            </View>
            <ProgressBar
              progress={myProgress.progress_percentage}
              height={12}
              color={myProgress.progress_percentage >= 100 ? colors.success : colors.primary}
            />
            <View style={styles.progressStats}>
              <Text style={styles.progressStat}>
                📝 {myProgress.checkin_count} check-ins
              </Text>
              {myProgress.current_streak > 0 && (
                <Text style={styles.progressStat}>
                  🔥 {myProgress.current_streak} day streak
                </Text>
              )}
            </View>
          </Card>
        )}

        {/* Check-in Button */}
        {goal.is_member && goal.is_active && (
          <Button
            title={`Log Progress (+${goal.unit})`}
            onPress={() => setShowCheckinModal(true)}
            style={styles.checkinButton}
          />
        )}

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'leaderboard' && styles.tabActive]}
            onPress={() => setActiveTab('leaderboard')}
          >
            <Text style={[styles.tabText, activeTab === 'leaderboard' && styles.tabTextActive]}>
              🏆 Leaderboard
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'activity' && styles.tabActive]}
            onPress={() => setActiveTab('activity')}
          >
            <Text style={[styles.tabText, activeTab === 'activity' && styles.tabTextActive]}>
              📝 Activity
            </Text>
          </TouchableOpacity>
        </View>

        {/* Leaderboard */}
        {activeTab === 'leaderboard' && (
          <View style={styles.leaderboard}>
            {leaderboard.map((member, index) => (
              <Card key={member.id} style={styles.leaderboardItem}>
                <View style={styles.leaderboardRow}>
                  <Text style={styles.rank}>#{index + 1}</Text>
                  <Avatar source={member.user.avatar} name={member.user.username} size={40} />
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{member.user.username}</Text>
                    <Text style={styles.memberProgress}>
                      {member.total_progress} {goal.unit}
                    </Text>
                  </View>
                  <ProgressBar
                    progress={member.progress_percentage}
                    height={6}
                    style={styles.memberProgressBar}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* Activity Feed */}
        {activeTab === 'activity' && (
          <View style={styles.activity}>
            {feed.length === 0 ? (
              <Text style={styles.emptyText}>No check-ins yet. Be the first!</Text>
            ) : (
              feed.map(checkin => (
                <CheckInCard
                  key={checkin.id}
                  checkin={checkin}
                  onCheer={handleCheer}
                />
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Check-in Modal */}
      <Modal
        visible={showCheckinModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCheckinModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Log Progress</Text>
            <Text style={styles.modalSubtitle}>How much did you achieve?</Text>

            <View style={styles.valueInputContainer}>
              <TextInput
                style={styles.valueInput}
                value={checkinValue}
                onChangeText={setCheckinValue}
                placeholder="0"
                keyboardType="numeric"
                placeholderTextColor={colors.textTertiary}
              />
              <Text style={styles.unitLabel}>{goal.unit}</Text>
            </View>

            <TextInput
              style={styles.noteInput}
              value={checkinNote}
              onChangeText={setCheckinNote}
              placeholder="Add a note (optional)"
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={500}
            />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setShowCheckinModal(false)}
                style={styles.modalButton}
              />
              <Button
                title="Submit"
                onPress={handleCheckin}
                loading={submitting}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  headerCard: {
    margin: spacing.md,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emoji: {
    fontSize: 48,
    marginRight: spacing.md,
  },
  goalInfo: {
    flex: 1,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  target: {
    ...typography.body,
    color: colors.textSecondary,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statBox: {
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  progressCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressValue: {
    ...typography.body,
    color: colors.textSecondary,
  },
  progressPercent: {
    ...typography.label,
    color: colors.primary,
  },
  progressStats: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.md,
  },
  progressStat: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  checkinButton: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.lg,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.md,
  },
  tabActive: {
    backgroundColor: colors.surface,
  },
  tabText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
  },
  leaderboard: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  leaderboardItem: {
    marginBottom: spacing.sm,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rank: {
    ...typography.h4,
    color: colors.primary,
    width: 40,
  },
  memberInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  memberName: {
    ...typography.label,
    color: colors.textPrimary,
  },
  memberProgress: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  memberProgressBar: {
    width: 60,
  },
  activity: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  valueInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  valueInput: {
    ...typography.h1,
    color: colors.primary,
    textAlign: 'center',
    minWidth: 100,
    paddingHorizontal: spacing.md,
  },
  unitLabel: {
    ...typography.h3,
    color: colors.textSecondary,
  },
  noteInput: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: spacing.lg,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalButton: {
    flex: 1,
  },
});

export default GoalDetailScreen;
