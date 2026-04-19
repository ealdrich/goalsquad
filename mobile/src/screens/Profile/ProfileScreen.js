/**
 * Profile Screen
 * User profile with stats, achievements, and settings
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Card, Avatar, Button } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { achievementsAPI, friendsAPI } from '../../services/api';
import { colors, spacing, typography, borderRadius } from '../../utils/theme';

const ProfileScreen = ({ navigation }) => {
  const { user, logout, refreshUser } = useAuth();
  const [achievements, setAchievements] = useState([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [achievementsRes, friendsRes] = await Promise.all([
        achievementsAPI.list(),
        friendsAPI.list(),
      ]);
      setAchievements(achievementsRes.data);
      setFriendsCount(friendsRes.data.length);
    } catch (error) {
      console.error('Failed to fetch profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', onPress: logout, style: 'destructive' },
      ]
    );
  };

  const StatBox = ({ value, label, emoji }) => (
    <View style={styles.statBox}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Profile Header */}
        <Card style={styles.profileCard}>
          <Avatar
            source={user?.avatar}
            name={user?.username}
            size={80}
            style={styles.avatar}
          />
          <Text style={styles.username}>{user?.username}</Text>
          {user?.bio && <Text style={styles.bio}>{user.bio}</Text>}
          
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </Card>

        {/* Stats Grid */}
        <Card style={styles.statsCard}>
          <View style={styles.statsGrid}>
            <StatBox
              value={user?.current_streak || 0}
              label="Current Streak"
              emoji="🔥"
            />
            <StatBox
              value={user?.longest_streak || 0}
              label="Longest Streak"
              emoji="⚡"
            />
            <StatBox
              value={user?.total_checkins || 0}
              label="Check-ins"
              emoji="📝"
            />
            <StatBox
              value={user?.total_goals_completed || 0}
              label="Goals Done"
              emoji="🎯"
            />
            <StatBox
              value={friendsCount}
              label="Friends"
              emoji="👥"
            />
            <StatBox
              value={achievements.length}
              label="Badges"
              emoji="🏆"
            />
          </View>
        </Card>

        {/* Achievements */}
        <Card style={styles.achievementsCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Achievements</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Achievements')}>
              <Text style={styles.seeAllLink}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {achievements.length === 0 ? (
            <Text style={styles.emptyText}>
              Start achieving goals to earn badges! 🌟
            </Text>
          ) : (
            <View style={styles.achievementsList}>
              {achievements.slice(0, 6).map(achievement => (
                <View key={achievement.id} style={styles.achievementBadge}>
                  <Text style={styles.achievementEmoji}>{achievement.emoji}</Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Menu Items */}
        <Card style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Friends')}
          >
            <Text style={styles.menuEmoji}>👥</Text>
            <Text style={styles.menuText}>Friends</Text>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Invites')}
          >
            <Text style={styles.menuEmoji}>✉️</Text>
            <Text style={styles.menuText}>Invitations</Text>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.menuEmoji}>⚙️</Text>
            <Text style={styles.menuText}>Settings</Text>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>
        </Card>

        {/* Logout */}
        <Button
          title="Log Out"
          variant="outline"
          onPress={handleLogout}
          style={styles.logoutButton}
        />

        {/* Version */}
        <Text style={styles.version}>GoalSquad v1.0.0</Text>
      </ScrollView>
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
    padding: spacing.md,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  avatar: {
    marginBottom: spacing.md,
  },
  username: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  bio: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  editButton: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.gray100,
  },
  editButtonText: {
    ...typography.label,
    color: colors.primary,
  },
  statsCard: {
    marginTop: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statBox: {
    width: '33.33%',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  statEmoji: {
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.h3,
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  achievementsCard: {
    marginTop: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  seeAllLink: {
    ...typography.label,
    color: colors.primary,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  achievementsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  achievementBadge: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.secondary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  achievementEmoji: {
    fontSize: 24,
  },
  menuCard: {
    marginTop: spacing.md,
    padding: 0,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuEmoji: {
    fontSize: 20,
    marginRight: spacing.md,
  },
  menuText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  menuArrow: {
    ...typography.h3,
    color: colors.textTertiary,
  },
  logoutButton: {
    marginTop: spacing.lg,
  },
  version: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
});

export default ProfileScreen;
