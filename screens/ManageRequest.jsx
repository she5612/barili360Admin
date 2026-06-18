/**
 * ManageRequests.jsx
 * "Manage Requests" screen — admin queue for document release requests
 *
 * Data source: Firestore -> bolocboloc/bolocboloc/releasedDocs
 *   rel_dateReleased   timestamp  (set when admin approves)
 *   rel_dateRequested  timestamp
 *   rel_docName        string     e.g. "CV Letter"
 *   rel_price          number     e.g. 5
 *   rel_purpose        string     e.g. "Identification"
 *   rel_requestor      string     resident reference code, e.g. "BAR-BLC-0006"
 *   rel_status         string     assumed: "pending" | "released" | "rejected"
 *   rel_type           string     assumed: "Online" | "Walk-in"
 *
 * Assumptions made (adjust if your schema differs):
 *  1. rel_status uses the three values above. Anything else falls back to a
 *     neutral "Unknown" badge instead of crashing.
 *  2. rel_requestor is NOT the citizen's Firestore doc id — it's a separate
 *     code. To show a friendly name instead of that code, we try to match it
 *     against a few likely fields on the citizen record (see
 *     CANDIDATE_ID_FIELDS below). Update that list to match your real field
 *     name, or the screen will just display the raw code, which still works.
 *  3. The default tab is "Pending" since that's the admin's actual queue —
 *     switch tabs to review released/rejected history.
 *
 * Before using this screen in your app, double check:
 *  1. The Firebase import path below matches where your `db` instance is exported from.
 *  2. You have `@expo/vector-icons` installed (it ships with Expo by default).
 *  3. Your navigator has a "RequestDetails" screen registered (see RequestDetails.jsx).
 */

import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase/firebase"; // 👈 adjust to match your project structure

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------

const STATUS_META = {
  pending: { label: "Pending", bg: "#FFFBEB", text: "#B45309", icon: "time-outline" },
  released: { label: "Released", bg: "#F0FDF4", text: "#16A34A", icon: "checkmark-circle" },
  rejected: { label: "Rejected", bg: "#FEF2F2", text: "#DC2626", icon: "close-circle" },
};
const DEFAULT_STATUS_META = { label: "Unknown", bg: "#F1F5F9", text: "#475569", icon: "help-circle-outline" };
const getStatusMeta = (status) => STATUS_META[(status || "").toLowerCase()] || DEFAULT_STATUS_META;

const TYPE_META = {
  online: { bg: "#EFF6FF", text: "#2563EB", icon: "globe-outline" },
  "walk-in": { bg: "#F5F3FF", text: "#7C3AED", icon: "walk-outline" },
};
const DEFAULT_TYPE_META = { bg: "#F1F5F9", text: "#475569", icon: "document-outline" };
const getTypeMeta = (type) => TYPE_META[(type || "").toLowerCase()] || DEFAULT_TYPE_META;

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "released", label: "Released" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

const TYPE_OPTIONS = ["All", "Online", "Walk-in"];

// Adjust these to whichever field on your citizen documents actually stores
// the "BAR-BLC-0006"-style code used in rel_requestor.
const CANDIDATE_ID_FIELDS = ["cit_id", "cit_resident_id", "cit_brgy_id", "cit_control_no"];

const formatCurrency = (amount) => {
  const value = Number(amount);
  if (Number.isNaN(value)) return "—";
  return `₱${value.toFixed(2)}`;
};

const formatDateTime = (timestamp) => {
  if (!timestamp) return "—";
  const dateObj = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (Number.isNaN(dateObj.getTime())) return "—";
  const datePart = dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const timePart = dateObj.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${datePart} · ${timePart}`;
};

const buildResidentLookup = (citizens) => {
  const map = {};
  citizens.forEach((citizen) => {
    const keys = [citizen.id, ...CANDIDATE_ID_FIELDS.map((field) => citizen[field])].filter(Boolean);
    keys.forEach((key) => {
      map[key] = citizen;
    });
  });
  return map;
};

const getRequestorInfo = (requestorId, lookup) => {
  const citizen = lookup[requestorId];
  if (!citizen) {
    return { name: requestorId || "Unknown requestor", purok: null, citizenId: null };
  }
  const middleInitial = citizen.cit_mname ? `${citizen.cit_mname.charAt(0)}.` : "";
  const name = [citizen.cit_fname, middleInitial, citizen.cit_lname, citizen.cit_extname]
    .filter(Boolean)
    .join(" ");
  return { name: name || requestorId, purok: citizen.cit_purok || null, citizenId: citizen.id };
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ManageRequests() {
  const navigation = useNavigation();

  const [requests, setRequests] = useState([]);
  const [residentLookup, setResidentLookup] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedType, setSelectedType] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");

  useEffect(() => {
    setLoading(true);

    const requestsQuery = query(
      collection(db, "bolocboloc/bolocboloc/releasedDocs"),
      orderBy("rel_dateRequested", "desc")
    );

    const unsubscribe = onSnapshot(
      requestsQuery,
      (snapshot) => {
        const data = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        setRequests(data);
        setError(null);
        setLoading(false);
        setRefreshing(false);
      },
      (err) => {
        console.error("Error fetching document requests:", err);
        setError("Failed to load requests. Pull down to retry.");
        setLoading(false);
        setRefreshing(false);
      }
    );

    return () => unsubscribe();
  }, [refreshKey]);

  // Best-effort name lookup. If citizen reads are restricted or the field
  // names don't match, this just silently leaves the raw requestor code
  // showing everywhere — nothing else on the screen depends on it.
  useEffect(() => {
    const citizensQuery = collection(db, "bolocboloc/bolocboloc/citizens");
    const unsubscribe = onSnapshot(
      citizensQuery,
      (snapshot) => {
        const citizens = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        setResidentLookup(buildResidentLookup(citizens));
      },
      (err) => {
        console.warn("Resident lookup unavailable:", err);
      }
    );

    return () => unsubscribe();
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { pending: 0, released: 0, rejected: 0, all: requests.length };
    requests.forEach((r) => {
      const key = (r.rel_status || "").toLowerCase();
      if (counts[key] !== undefined) counts[key] += 1;
    });
    return counts;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const trimmedQuery = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      const matchesTab = activeTab === "all" ? true : (r.rel_status || "").toLowerCase() === activeTab;
      const matchesType =
        selectedType && selectedType !== "All" ? (r.rel_type || "") === selectedType : true;
      const requestorName = getRequestorInfo(r.rel_requestor, residentLookup).name;
      const matchesSearch = trimmedQuery
        ? (r.rel_docName || "").toLowerCase().includes(trimmedQuery) ||
          (r.rel_requestor || "").toLowerCase().includes(trimmedQuery) ||
          requestorName.toLowerCase().includes(trimmedQuery)
        : true;
      return matchesTab && matchesType && matchesSearch;
    });
  }, [requests, searchQuery, selectedType, activeTab, residentLookup]);

  const hasActiveFilters = Boolean(selectedType && selectedType !== "All");

  const onRefresh = () => {
    setRefreshing(true);
    setRefreshKey((prev) => prev + 1);
  };

  const clearFilters = () => setSelectedType(null);

  const goToDetails = (request) => {
    const requestor = getRequestorInfo(request.rel_requestor, residentLookup);
    navigation.navigate("RequestDetails", {
      requestId: request.id,
      requestorName: requestor.name,
      requestorCitizenId: requestor.citizenId,
      requestorPurok: requestor.purok,
    });
  };

  const renderItem = ({ item }) => {
    const statusMeta = getStatusMeta(item.rel_status);
    const typeMeta = getTypeMeta(item.rel_type);
    const requestor = getRequestorInfo(item.rel_requestor, residentLookup);

    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={() => goToDetails(item)}>
        <View style={styles.cardTopRow}>
          <View style={styles.cardTitleWrap}>
            <Text style={styles.cardDocName} numberOfLines={1}>
              {item.rel_docName || "Untitled Request"}
            </Text>
            <View style={styles.requestorRow}>
              <Ionicons name="person-outline" size={12} color="#94A3B8" />
              <Text style={styles.cardRequestor} numberOfLines={1}>
                {requestor.name}
              </Text>
            </View>
          </View>

          <View style={[styles.statusPill, { backgroundColor: statusMeta.bg }]}>
            <Ionicons name={statusMeta.icon} size={12} color={statusMeta.text} />
            <Text style={[styles.statusPillText, { color: statusMeta.text }]}>{statusMeta.label}</Text>
          </View>
        </View>

        <View style={styles.cardMetaRow}>
          <View style={[styles.typeTag, { backgroundColor: typeMeta.bg }]}>
            <Ionicons name={typeMeta.icon} size={11} color={typeMeta.text} />
            <Text style={[styles.typeTagText, { color: typeMeta.text }]}>{item.rel_type || "—"}</Text>
          </View>
          <Text style={styles.cardPrice}>{formatCurrency(item.rel_price)}</Text>
          <Text style={styles.cardDate} numberOfLines={1}>
            {formatDateTime(item.rel_dateRequested)}
          </Text>
        </View>

        {item.rel_purpose ? (
          <Text style={styles.cardPurpose} numberOfLines={1}>
            Purpose: {item.rel_purpose}
          </Text>
        ) : null}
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
        <Text style={styles.headerTitle}>Manage Requests</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Search + Filter */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by document or requestor"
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
            name={hasActiveFilters ? "funnel" : "funnel-outline"}
            size={18}
            color={hasActiveFilters ? "#4F46E5" : "#1E293B"}
          />
          {hasActiveFilters ? <View style={styles.filterDot} /> : null}
        </TouchableOpacity>
      </View>

      {/* Status tabs */}
      <View style={styles.tabsBar}>
        {STATUS_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabSegment, isActive && styles.tabSegmentActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabSegmentText, isActive && styles.tabSegmentTextActive]} numberOfLines={1}>
                {tab.label}
              </Text>
              <View style={[styles.tabCountBadge, isActive && styles.tabCountBadgeActive]}>
                <Text style={[styles.tabCountText, isActive && styles.tabCountTextActive]}>
                  {statusCounts[tab.key] ?? 0}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.resultsCount}>
        {filteredRequests.length} request{filteredRequests.length !== 1 ? "s" : ""} found
      </Text>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* List */}
      {loading && requests.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading requests...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4F46E5"]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={40} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No requests found</Text>
              <Text style={styles.emptySubtitle}>Try a different tab, search, or filter</Text>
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
              <Text style={styles.modalTitle}>Filter Requests</Text>
              <TouchableOpacity onPress={() => setFilterVisible(false)}>
                <Ionicons name="close" size={24} color="#1E293B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterSectionTitle}>Request Type</Text>
            <View style={styles.chipsRow}>
              {TYPE_OPTIONS.map((type) => {
                const isSelected = (selectedType || "All") === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => setSelectedType(type === "All" ? null : type)}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{type}</Text>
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
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 16,
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
  },
  filterButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  filterButtonActive: {
    backgroundColor: "#EEF2FF",
    borderColor: "#C7D2FE",
  },
  filterDot: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#4F46E5",
  },
  tabsBar: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tabSegment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 11,
  },
  tabSegmentActive: {
    backgroundColor: "#4F46E5",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabSegmentText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  tabSegmentTextActive: {
    color: "#FFFFFF",
  },
  tabCountBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  tabCountBadgeActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  tabCountText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#475569",
  },
  tabCountTextActive: {
    color: "#FFFFFF",
  },
  resultsCount: {
    fontSize: 12,
    color: "#94A3B8",
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 4,
  },
  errorBanner: {
    backgroundColor: "#FEF2F2",
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: "#DC2626",
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    padding: 14,
    marginBottom: 10,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardDocName: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#0F172A",
  },
  requestorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  cardRequestor: {
    fontSize: 12.5,
    color: "#64748B",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusPillText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  cardMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  typeTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  typeTagText: {
    fontSize: 11,
    fontWeight: "600",
  },
  cardPrice: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#0F172A",
  },
  cardDate: {
    flex: 1,
    fontSize: 11.5,
    color: "#94A3B8",
    textAlign: "right",
  },
  cardPurpose: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 8,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#94A3B8",
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#475569",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: "#94A3B8",
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 24,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  filterSectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginTop: 12,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  chipSelected: {
    backgroundColor: "#4F46E5",
    borderColor: "#4F46E5",
  },
  chipText: {
    fontSize: 12.5,
    color: "#475569",
    fontWeight: "500",
  },
  chipTextSelected: {
    color: "#FFFFFF",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  clearButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#F1F5F9",
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  applyButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#4F46E5",
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});