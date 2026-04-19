/**
 * Create Goal Screen
 * Form to create a new goal room
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Button, Input, Card } from '../../components';
import { goalsAPI } from '../../services/api';
import { colors, spacing, typography, borderRadius } from '../../utils/theme';

const GOAL_TYPES = [
  { value: 'cumulative', label: 'Cumulative', description: 'Add up progress over time', emoji: '📊' },
  { value: 'streak', label: 'Streak', description: 'Maintain a daily habit', emoji: '🔥' },
  { value: 'milestone', label: 'Milestone', description: 'Hit specific targets', emoji: '🎯' },
];

const EMOJIS = ['🎯', '🏃', '📚', '💪', '🧘', '✍️', '💰', '🎨', '🎵', '🌱', '⭐', '🚀'];

const CreateGoalScreen = ({ navigation }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [goalType, setGoalType] = useState('cumulative');
  const [targetValue, setTargetValue] = useState('');
  const [unit, setUnit] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    
    if (!title.trim()) newErrors.title = 'Title is required';
    if (!targetValue || isNaN(parseFloat(targetValue))) {
      newErrors.targetValue = 'Enter a valid target number';
    }
    if (!unit.trim()) newErrors.unit = 'Unit is required (e.g., miles, books, days)';
    if (!endDate) newErrors.endDate = 'End date is required';
    if (new Date(endDate) <= new Date(startDate)) {
      newErrors.endDate = 'End date must be after start date';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const { data } = await goalsAPI.create({
        title: title.trim(),
        description: description.trim(),
        emoji,
        goal_type: goalType,
        target_value: parseFloat(targetValue),
        unit: unit.trim(),
        start_date: startDate,
        end_date: endDate,
        is_public: isPublic,
      });
      
      navigation.replace('GoalDetail', { goalId: data.id });
    } catch (error) {
      Alert.alert('Error', 'Failed to create goal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create Goal Room</Text>
        <Text style={styles.subtitle}>Set up a goal and invite friends to join</Text>

        {/* Emoji Picker */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Choose an Emoji</Text>
          <View style={styles.emojiGrid}>
            {EMOJIS.map(e => (
              <TouchableOpacity
                key={e}
                style={[styles.emojiOption, emoji === e && styles.emojiSelected]}
                onPress={() => setEmoji(e)}
              >
                <Text style={styles.emojiText}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Basic Info */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Goal Details</Text>
          
          <Input
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Run 100 miles this month"
            maxLength={100}
            error={errors.title}
          />
          
          <Input
            label="Description (optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="What's this goal about?"
            multiline
            numberOfLines={3}
            maxLength={500}
          />
        </Card>

        {/* Goal Type */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Goal Type</Text>
          {GOAL_TYPES.map(type => (
            <TouchableOpacity
              key={type.value}
              style={[styles.typeOption, goalType === type.value && styles.typeSelected]}
              onPress={() => setGoalType(type.value)}
            >
              <Text style={styles.typeEmoji}>{type.emoji}</Text>
              <View style={styles.typeInfo}>
                <Text style={styles.typeLabel}>{type.label}</Text>
                <Text style={styles.typeDescription}>{type.description}</Text>
              </View>
              <View style={[styles.radio, goalType === type.value && styles.radioSelected]} />
            </TouchableOpacity>
          ))}
        </Card>

        {/* Target */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Target</Text>
          <View style={styles.targetRow}>
            <Input
              label="Target Value"
              value={targetValue}
              onChangeText={setTargetValue}
              placeholder="100"
              keyboardType="numeric"
              style={styles.targetInput}
              error={errors.targetValue}
            />
            <Input
              label="Unit"
              value={unit}
              onChangeText={setUnit}
              placeholder="miles"
              style={styles.unitInput}
              error={errors.unit}
            />
          </View>
        </Card>

        {/* Dates */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <View style={styles.dateRow}>
            <Input
              label="Start Date"
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              style={styles.dateInput}
            />
            <Input
              label="End Date"
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              style={styles.dateInput}
              error={errors.endDate}
            />
          </View>
        </Card>

        {/* Visibility */}
        <Card style={styles.section}>
          <TouchableOpacity
            style={styles.visibilityOption}
            onPress={() => setIsPublic(!isPublic)}
          >
            <View style={styles.visibilityInfo}>
              <Text style={styles.visibilityLabel}>
                {isPublic ? '🌍 Public' : '🔒 Private'}
              </Text>
              <Text style={styles.visibilityDescription}>
                {isPublic
                  ? 'Anyone can discover and join'
                  : 'Only invited friends can join'}
              </Text>
            </View>
            <View style={[styles.toggle, isPublic && styles.toggleActive]}>
              <View style={[styles.toggleKnob, isPublic && styles.toggleKnobActive]} />
            </View>
          </TouchableOpacity>
        </Card>

        {/* Create Button */}
        <Button
          title="Create Goal Room"
          onPress={handleCreate}
          loading={loading}
          style={styles.createButton}
        />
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
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  emojiOption: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    backgroundColor: colors.gray100,
  },
  emojiSelected: {
    backgroundColor: colors.primary + '20',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  emojiText: {
    fontSize: 24,
  },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  typeSelected: {
    backgroundColor: colors.primary + '10',
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  typeEmoji: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  typeInfo: {
    flex: 1,
  },
  typeLabel: {
    ...typography.label,
    color: colors.textPrimary,
  },
  typeDescription: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.gray300,
  },
  radioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  targetRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  targetInput: {
    flex: 1,
  },
  unitInput: {
    flex: 1,
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dateInput: {
    flex: 1,
  },
  visibilityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  visibilityInfo: {
    flex: 1,
  },
  visibilityLabel: {
    ...typography.label,
    color: colors.textPrimary,
  },
  visibilityDescription: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.gray300,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: colors.primary,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  toggleKnobActive: {
    marginLeft: 22,
  },
  createButton: {
    marginBottom: spacing.xxl,
  },
});

export default CreateGoalScreen;
