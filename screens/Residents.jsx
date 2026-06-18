/**
 * Resident.jsx
 * "Manage Residents" screen
 *
 * Data source: Firestore -> bolocboloc/bolocboloc/citizens
 *
 * Before using this screen in your app, double check:
 *  1. The Firebase import path below matches where your `db` instance is exported from.
 *  2. You have `@expo/vector-icons` installed (it ships with Expo by default).
 *  3. Your navigator has a "ResidentDetails" screen registered, OR rename the
 *     navigation target in `goToDetails` to whatever you build later.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase/firebase.js'; // 👈 adjust to match your project structure

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const getFullName = (citizen) => {
  const middleInitial = citizen.cit_mname ? `${citizen.cit_mname.charAt(0)}.` : '';
  const parts = [citizen.cit_fname, middleInitial, citizen.cit_lname, citizen.cit_extname].filter(
    Boolean
  );
  return parts.join(' ') || 'Unnamed Resident';
};

const getGenderBadgePalette = (gender) => {
  if (gender === 'Male') return { bg: '#EFF6FF', text: '#2563EB' };
  if (gender === 'Female') return { bg: '#FDF2F8', text: '#DB2777' };
  return { bg: '#F1F5F9', text: '#475569' };
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Resident() {
  const navigation = useNavigation();

  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedPurok, setSelectedPurok] = useState(null);
  const [selectedGender, setSelectedGender] = useState(null);

  useEffect(() => {
    setLoading(true);

    const citizensQuery = query(
      collection(db, 'bolocboloc/bolocboloc/citizens'),
      orderBy('cit_lname')
    );

    const unsubscribe = onSnapshot(
      citizensQuery,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setResidents(data);
        setError(null);
        setLoading(false);
        setRefreshing(false);
      },
      (err) => {
        console.error('Error fetching residents:', err);
        setError('Failed to load residents. Pull down to retry.');
        setLoading(false);
        setRefreshing(false);
      }
    );

    return () => unsubscribe();
  }, [refreshKey]);

  const purokOptions = useMemo(() => {
    const unique = Array.from(new Set(residents.map((r) => r.cit_purok).filter(Boolean))).sort();
    return ['All', ...unique];
  }, [residents]);

  const genderOptions = useMemo(() => {
    const unique = Array.from(new Set(residents.map((r) => r.cit_gender).filter(Boolean))).sort();
    return ['All', ...unique];
  }, [residents]);

  const filteredResidents = useMemo(() => {
    const trimmedQuery = searchQuery.trim().toLowerCase();
    return residents.filter((r) => {
      const matchesSearch = trimmedQuery
        ? (r.cit_lname || '').toLowerCase().includes(trimmedQuery)
        : true;
      const matchesPurok =
        selectedPurok && selectedPurok !== 'All' ? r.cit_purok === selectedPurok : true;
      const matchesGender =
        selectedGender && selectedGender !== 'All' ? r.cit_gender === selectedGender : true;
      return matchesSearch && matchesPurok && matchesGender;
    });
  }, [residents, searchQuery, selectedPurok, selectedGender]);

  const hasActiveFilters = Boolean(
    (selectedPurok && selectedPurok !== 'All') || (selectedGender && selectedGender !== 'All')
  );

  const onRefresh = () => {
    setRefreshing(true);
    setRefreshKey((prev) => prev + 1);
  };

  const clearFilters = () => {
    setSelectedPurok(null);
    setSelectedGender(null);
  };

  const goToDetails = (citizen) => {
    // TODO: build the "ResidentDetails" screen and register it in your navigator.
    navigation.navigate('ResidentDetails', { residentId: citizen.id });
  };

  const renderItem = ({ item }) => {
    const genderBadge = getGenderBadgePalette(item.cit_gender);

    return (
      <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={() => goToDetails(item)}>
        <View style={styles.flexName}>
          <Text style={styles.fullName}>{getFullName(item)}</Text>
        </View>

        <View style={styles.flexPurok}>
          <Text style={styles.cellText} numberOfLines={1}>
            {item.cit_purok || '—'}
          </Text>
        </View>

        <View style={styles.flexGender}>
          <View style={[styles.genderBadge, { backgroundColor: genderBadge.bg }]}>
            <Text style={[styles.genderBadgeText, { color: genderBadge.text }]}>
              {item.cit_gender ? item.cit_gender.charAt(0).toUpperCase() : '—'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.dotsButton}
          onPress={() => goToDetails(item)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="ellipsis-vertical" size={18} color="#94A3B8" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Residents</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Search + Filter */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Last Name"
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
        </View>
        <TouchableOpacity
          style={[styles.filterButton, hasActiveFilters && styles.filterButtonActive]}
          onPress={() => setFilterVisible(true)}
        >
          <Ionicons
            name={hasActiveFilters ? 'funnel' : 'funnel-outline'}
            size={18}
            color={hasActiveFilters ? '#4F46E5' : '#1E293B'}
          />
          {hasActiveFilters ? <View style={styles.filterDot} /> : null}
        </TouchableOpacity>
      </View>

      <Text style={styles.resultsCount}>
        {filteredResidents.length} resident{filteredResidents.length !== 1 ? 's' : ''} found
      </Text>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Column headers */}
      <View style={styles.columnHeaderRow}>
        <Text style={[styles.columnHeaderText, styles.flexName]}>Full Name</Text>
        <Text style={[styles.columnHeaderText, styles.flexPurok]}>Purok</Text>
        <Text style={[styles.columnHeaderText, styles.flexGender]}>Sex</Text>
        <View style={styles.dotsButton} />
      </View>

      {/* List */}
      {loading && residents.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading residents...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredResidents}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={40} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No residents found</Text>
              <Text style={styles.emptySubtitle}>Try adjusting your search or filters</Text>
            </View>
          }
        />
      )}

      {/* Filter Modal */}
      <Modal
        visible={filterVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Residents</Text>
              <TouchableOpacity onPress={() => setFilterVisible(false)}>
                <Ionicons name="close" size={24} color="#1E293B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterSectionTitle}>Purok</Text>
            <View style={styles.chipsRow}>
              {purokOptions.map((purok) => {
                const isSelected = (selectedPurok || 'All') === purok;
                return (
                  <TouchableOpacity
                    key={purok}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => setSelectedPurok(purok === 'All' ? null : purok)}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                      {purok}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.filterSectionTitle}>Gender</Text>
            <View style={styles.chipsRow}>
              {genderOptions.map((gender) => {
                const isSelected = (selectedGender || 'All') === gender;
                return (
                  <TouchableOpacity
                    key={gender}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => setSelectedGender(gender === 'All' ? null : gender)}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                      {gender}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
                <Text style={styles.clearButtonText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={() => setFilterVisible(false)}>
                <Text style={styles.applyButtonText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: '#EEF2F6',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  filterButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EEF2F6',
  },
  filterButtonActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  filterDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4F46E5',
  },
  resultsCount: {
    fontSize: 12,
    color: '#94A3B8',
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
  },
  columnHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    marginTop: 14,
    marginBottom: 6,
    gap: 8,
  },
  columnHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  flexName: {
    flex: 3,
    justifyContent: 'center',
  },
  flexPurok: {
    flex: 1,
  },
  flexGender: {
    flex: 0.5,
    alignItems: 'center',
    textAlign: 'center',
  },
  dotsButton: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  fullName: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  cellText: {
    fontSize: 13,
    color: '#475569',
  },
  genderBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#94A3B8',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#94A3B8',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  filterSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 12,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
  },
  chipSelected: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  chipText: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  clearButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: '#4F46E5',
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});