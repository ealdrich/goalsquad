/**
 * Friends Screen
 * Manage friends and friend requests
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { Card, Avatar, Button } from '../../components';
import { friendsAPI, usersAPI } from '../../services/api';
import { colors, spacing, typography, borderRadius } from '../../utils/theme';

const FriendsScreen = ({ navigation }) => {
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('friends');

  const fetchData = async () => {
    try {
      const [friendsRes, pendingRes] = await Promise.all([
        friendsAPI.list(),
        friendsAPI.pending(),
      ]);
      setFriends(friendsRes.data);
      setPendingRequests(pendingRes.data);
    } catch (error) {
      console.error('Failed to fetch friends:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, []);

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const { data } = await usersAPI.search(query);
      // Filter out existing friends
      const friendIds = friends.map(f => f.id);
      setSearchResults(data.filter(u => !friendIds.includes(u.id)));
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const handleSendRequest = async (username) => {
    try {
      await friendsAPI.sendRequest(username);
      Alert.alert('Success', `Friend request sent to ${username}`);
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to send request');
    }
  };

  const handleAcceptRequest = async (request) => {
    try {
      await friendsAPI.accept(request.id);
      fetchData();
    } catch (error) {
      Alert.alert('Error', 'Failed to accept request');
    }
  };

  const handleDeclineRequest = async (request) => {
    try {
      await friendsAPI.decline(request.id);
      fetchData();
    } catch (error) {
      Alert.alert('Error', 'Failed to decline request');
    }
  };

  const renderFriend = ({ item }) => (
    <Card style={styles.friendCard}>
      <TouchableOpacity
        style={styles.friendRow}
        onPress={() => navigation.navigate('UserProfile', { userId: item.id })}
      >
        <Avatar source={item.avatar} name={item.username} size={48} />
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>{item.username}</Text>
          <Text style={styles.friendStats}>
            🔥 {item.current_streak} • 📝 {item.total_checkins}
          </Text>
        </View>
      </TouchableOpacity>
    </Card>
  );

  const renderPendingRequest = ({ item }) => (
    <Card style={styles.requestCard}>
      <View style={styles.requestRow}>
        <Avatar source={item.from_user.avatar} name={item.from_user.username} size={48} />
        <View style={styles.requestInfo}>
          <Text style={styles.requestName}>{item.from_user.username}</Text>
          <Text style={styles.requestText}>wants to be friends</Text>
        </View>
      </View>
      <View style={styles.requestActions}>
        <Button
          title="Accept"
          size="sm"
          onPress={() => handleAcceptRequest(item)}
          style={styles.acceptButton}
        />
        <Button
          title="Decline"
          variant="outline"
          size="sm"
          onPress={() => handleDeclineRequest(item)}
        />
      </View>
    </Card>
  );

  const renderSearchResult = ({ item }) => (
    <Card style={styles.searchResultCard}>
      <View style={styles.searchResultRow}>
        <Avatar source={item.avatar} name={item.username} size={40} />
        <Text style={styles.searchResultName}>{item.username}</Text>
        <Button
          title="Add"
          size="sm"
          onPress={() => handleSendRequest(item.username)}
        />
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Search */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={handleSearch}
          placeholder="Search users by username..."
          placeholderTextColor={colors.textTertiary}
        />
      </View>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <View style={styles.searchResults}>
          <Text style={styles.sectionTitle}>Search Results</Text>
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id.toString()}
            horizontal={false}
            scrollEnabled={false}
          />
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'friends' && styles.tabActive]}
          onPress={() => setActiveTab('friends')}
        >
          <Text style={[styles.tabText, activeTab === 'friends' && styles.tabTextActive]}>
            Friends ({friends.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'requests' && styles.tabActive]}
          onPress={() => setActiveTab('requests')}
        >
          <Text style={[styles.tabText, activeTab === 'requests' && styles.tabTextActive]}>
            Requests ({pendingRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'friends' ? (
        <FlatList
          data={friends}
          renderItem={renderFriend}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No friends yet. Search for users to add! 👥
            </Text>
          }
        />
      ) : (
        <FlatList
          data={pendingRequests}
          renderItem={renderPendingRequest}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No pending requests</Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    padding: spacing.md,
  },
  searchInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
  },
  searchResults: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  searchResultCard: {
    marginBottom: spacing.sm,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchResultName: {
    ...typography.label,
    color: colors.textPrimary,
    flex: 1,
    marginLeft: spacing.md,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
  },
  list: {
    padding: spacing.md,
    paddingTop: 0,
  },
  friendCard: {
    marginBottom: spacing.sm,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  friendInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  friendName: {
    ...typography.label,
    color: colors.textPrimary,
  },
  friendStats: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  requestCard: {
    marginBottom: spacing.sm,
  },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  requestInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  requestName: {
    ...typography.label,
    color: colors.textPrimary,
  },
  requestText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  requestActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  acceptButton: {
    flex: 1,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});

export default FriendsScreen;
