/**
 * Feed Screen
 * Activity feed showing check-ins from friends and goal rooms
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { CheckInCard } from '../../components';
import { checkinsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../utils/theme';

const FeedScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchFeed = async () => {
    try {
      const { data } = await checkinsAPI.feed();
      setCheckins(data);
    } catch (error) {
      console.error('Failed to fetch feed:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFeed();
  }, []);

  const handleCheer = async (checkin) => {
    try {
      if (checkin.has_cheered) {
        await checkinsAPI.uncheer(checkin.id);
      } else {
        await checkinsAPI.cheer(checkin.id);
      }
      // Update local state
      setCheckins(prev =>
        prev.map(c =>
          c.id === checkin.id
            ? {
                ...c,
                has_cheered: !c.has_cheered,
                cheer_count: c.has_cheered ? c.cheer_count - 1 : c.cheer_count + 1,
              }
            : c
        )
      );
    } catch (error) {
      console.error('Failed to cheer:', error);
    }
  };

  const handleUserPress = (pressedUser) => {
    if (pressedUser.id !== user.id) {
      navigation.navigate('UserProfile', { userId: pressedUser.id });
    }
  };

  const renderItem = ({ item }) => (
    <CheckInCard
      checkin={item}
      onCheer={handleCheer}
      onUserPress={handleUserPress}
    />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyEmoji}>🎯</Text>
      <Text style={styles.emptyTitle}>No activity yet</Text>
      <Text style={styles.emptyText}>
        Join a goal room and start checking in to see activity here!
      </Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => navigation.navigate('Goals')}
      >
        <Text style={styles.emptyButtonText}>Browse Goals</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.greeting}>Welcome back, {user?.username}! 👋</Text>
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{user?.current_streak || 0}</Text>
          <Text style={styles.statLabel}>🔥 Streak</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{user?.total_checkins || 0}</Text>
          <Text style={styles.statLabel}>📝 Check-ins</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{user?.total_goals_completed || 0}</Text>
          <Text style={styles.statLabel}>🎯 Completed</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={checkins}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={!loading ? renderEmpty : null}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  greeting: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: spacing.lg,
    padding: spacing.md,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    ...typography.h2,
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  emptyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: spacing.lg,
  },
  emptyButtonText: {
    ...typography.label,
    color: colors.white,
  },
});

export default FeedScreen;
