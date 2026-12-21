import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, X, Check } from 'lucide-react-native';
import AppIcon from './AppIcon';
import { COLORS, FONTS, TYPOGRAPHY, RADIUS, SPACING } from '../../theme';

export default function AppDropdown({
  label,
  value,
  options = [],
  onSelect,
  placeholder = 'Select an option',
  error,
  required = false,
  disabled = false,
  leftIcon,
  dark = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, dark && styles.labelDark]}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.8}
        disabled={disabled}
        onPress={() => setVisible(true)}
        style={[
          styles.selector,
          dark && styles.selectorDark,
          error && styles.selectorError,
          disabled && styles.selectorDisabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${label || 'Dropdown'}: ${value || placeholder}`}
      >
        {leftIcon ? (
          <AppIcon
            icon={leftIcon}
            size={19}
            color={dark ? COLORS.textOnDarkMuted : COLORS.textSecondary}
            style={styles.leftIcon}
          />
        ) : null}
        <Text
          style={[
            styles.valueText,
            dark && styles.valueTextDark,
            !value && (dark ? styles.placeholderDark : styles.placeholderText),
          ]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <ChevronDown
          size={19}
          color={dark ? COLORS.textOnDarkMuted : COLORS.textSecondary}
        />
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setVisible(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{label || 'Select Option'}</Text>
                <TouchableOpacity
                  onPress={() => setVisible(false)}
                  accessibilityLabel="Close selector"
                >
                  <X size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <FlatList
                data={options}
                keyExtractor={(item) => String(item)}
                renderItem={({ item }) => {
                  const selected = item === value;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.optionRow,
                        selected && styles.optionRowSelected,
                      ]}
                      onPress={() => {
                        onSelect(item);
                        setVisible(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected && styles.optionTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                      {selected ? (
                        <Check size={18} color={COLORS.deepForest} />
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No options available</Text>
                }
              />
            </View>
          </SafeAreaView>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  labelDark: {
    color: COLORS.textOnDark,
  },
  required: {
    color: COLORS.error,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 50,
  },
  selectorDark: {
    backgroundColor: COLORS.darkSurface,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  selectorError: {
    borderColor: COLORS.error,
  },
  selectorDisabled: {
    backgroundColor: COLORS.surfaceAlt,
    opacity: 0.65,
  },
  leftIcon: {
    marginRight: SPACING.sm + 2,
  },
  valueText: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  valueTextDark: {
    color: COLORS.textOnDark,
  },
  placeholderText: {
    color: COLORS.textMuted,
  },
  placeholderDark: {
    color: COLORS.textOnDarkMuted,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginTop: SPACING.xs,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 27, 25, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    maxHeight: '72%',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    overflow: 'hidden',
    paddingBottom: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  modalTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  optionRowSelected: {
    backgroundColor: COLORS.accentLight,
  },
  optionText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  optionTextSelected: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    padding: SPACING.xl,
  },
});
