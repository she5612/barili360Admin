/**
 * RequestDetails.jsx
 *
 * Full detail screen for a single document request, with admin actions to
 * approve & release, reject, or revert a decision.
 *
 * Opened via:
 *   navigation.navigate("RequestDetails", {
 *     requestId: request.id,
 *     requestorName: requestor.name,        // optional, passed for speed
 *     requestorCitizenId: requestor.citizenId, // optional
 *     requestorPurok: requestor.purok,         // optional
 *   })
 * (already wired up in ManageRequests.jsx's row tap)
 *
 * Register it in AppStack.js:
 *   import RequestDetails from "../screens/RequestDetails";
 *   <Stack.Screen name="RequestDetails" component={RequestDetails} />
 *
 * Assumptions made (adjust if your schema differs):
 *  1. rel_status is one of "pending" | "released" | "rejected" (case-insensitive).
 *  2. Approving sets rel_status to "released" and stamps rel_dateReleased
 *     with the server time. Rejecting only changes rel_status.
 *  3. requestorName/requestorCitizenId/requestorPurok are passed in from the
 *     list screen (which already resolved them) to avoid a second Firestore
 *     read here. If this screen is opened without those params (e.g. a deep
 *     link), it falls back to showing the raw rel_requestor code.
 */

import { Ionicons } from "@expo/vector-icons";
import { doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../firebase/firebase";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STATUS_META = {
  pending: { label: "Pending", bg: "#FFFBEB", text: "#B45309", icon: "time-outline" },
  released: { label: "Released", bg: "#F0FDF4", text: "#16A34A", icon: "checkmark-circle" },
  rejected: { label: "Rejected", bg: "#FEF2F2", text: "#DC2626", icon: "close-circle" },
};
const DEFAULT_STATUS_META = { label: "Unknown", bg: "#F1F5F9", text: "#475569", icon: "help-circle-outline" };
const getStatusMeta = (status) => STATUS_META[(status || "").toLowerCase()] || DEFAULT_STATUS_META;

const TYPE_META = {
  online: { icon: "globe-outline" },
  "walk-in": { icon: "walk-outline" },
};
const DEFAULT_TYPE_META = { icon: "document-outline" };
const getTypeMeta = (type) => TYPE_META[(type || "").toLowerCase()] || DEFAULT_TYPE_META;

const formatCurrency = (amount) => {
  const value = Number(amount);
  if (Number.isNaN(value)) return "—";
  return `₱${value.toFixed(2)}`;
};

const formatDateTime = (timestamp) => {
  if (!timestamp) return "—";
  const dateObj = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (Number.isNaN(dateObj.getTime())) return "—";
  const datePart = dateObj.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const timePart = dateObj.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${datePart} · ${timePart}`;
};

// ---------------------------------------------------------------------------
// Small reusable pieces (mirrors ResidentDetails.jsx)
// ---------------------------------------------------------------------------

const Section = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionBody}>{children}</View>
  </View>
);

const InfoRow = ({ icon, label, value, onPress, valueColor, isLast }) => {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      style={[styles.infoRow, isLast && styles.infoRowLast]}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon} size={16} color="#64748B" />
      </View>
      <View style={styles.infoTextWrap}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={[styles.infoValue, valueColor && { color: valueColor }]} numberOfLines={2}>
          {value || "—"}
        </Text>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={16} color="#CBD5E1" /> : null}
    </Wrapper>
  );
};

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function RequestDetails({ navigation, route }) {
  const requestId = route?.params?.requestId;
  const passedRequestorName = route?.params?.requestorName;
  const passedRequestorCitizenId = route?.params?.requestorCitizenId;
  const passedRequestorPurok = route?.params?.requestorPurok;

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!requestId) {
      setError("No request was selected.");
      setLoading(false);
      return;
    }

    setLoading(true);
    const requestRef = doc(db, "bolocboloc", "bolocboloc", "releasedDocs", requestId);

    const unsubscribe = onSnapshot(
      requestRef,
      (snap) => {
        if (snap.exists()) {
          setRequest({ id: snap.id, ...snap.data() });
          setError(null);
        } else {
          setRequest(null);
          setError("This request could not be found.");
        }
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching request:", err);
        setError("Failed to load this request. Check your connection and try again.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [requestId]);

  const status = (request?.rel_status || "").toLowerCase();
  const statusMeta = getStatusMeta(request?.rel_status);
  const typeMeta = getTypeMeta(request?.rel_type);

  const requestorName = passedRequestorName || request?.rel_requestor || "Unknown requestor";

  const runUpdate = async (nextStatus, { stampReleaseDate = false } = {}) => {
    if (!requestId || updating) return;
    setUpdating(true);
    try {
      const payload = { rel_status: nextStatus };
      if (stampReleaseDate) payload.rel_dateReleased = serverTimestamp();
      await updateDoc(doc(db, "bolocboloc", "bolocboloc", "releasedDocs", requestId), payload);
    } catch (err) {
      console.error("Error updating request:", err);
      Alert.alert("Something went wrong", "Could not update this request. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  const confirmApprove = () => {
    Alert.alert(
      "Release this document?",
      `This marks "${request?.rel_docName || "this document"}" as released to the requestor.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Approve & Release", onPress: () => runUpdate("released", { stampReleaseDate: true }) },
      ]
    );
  };

  const confirmReject = () => {
    Alert.alert(
      "Reject this request?",
      "The requestor will need to submit a new request if this was a mistake.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reject", style: "destructive", onPress: () => runUpdate("rejected") },
      ]
    );
  };

  const confirmRevert = () => {
    Alert.alert("Move back to pending?", "This undoes the current status so it can be reviewed again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Revert", onPress: () => runUpdate("pending") },
    ]);
  };

  const goToResident = () => {
    if (passedRequestorCitizenId) {
      navigation.navigate("ResidentDetails", { residentId: passedRequestorCitizenId });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Request Details</Text>
        <View style={styles.headerButton} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.centerStateSubtitle}>Loading request...</Text>
        </View>
      ) : error || !request ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={40} color="#CBD5E1" />
          <Text style={styles.centerStateTitle}>{error || "Request not found"}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Hero */}
          <View style={styles.hero}>
            <View style={[styles.docIconWrap, { backgroundColor: statusMeta.bg }]}>
              <Ionicons name="document-text" size={32} color={statusMeta.text} />
            </View>
            <Text style={styles.heroDocName}>{request.rel_docName || "Untitled Request"}</Text>
            <Text style={styles.heroSubtitle}>{request.rel_purpose || "No purpose specified"}</Text>

            <View style={[styles.statusPillLarge, { backgroundColor: statusMeta.bg }]}>
              <Ionicons name={statusMeta.icon} size={13} color={statusMeta.text} />
              <Text style={[styles.statusPillLargeText, { color: statusMeta.text }]}>
                {statusMeta.label}
              </Text>
            </View>
          </View>

          {/* Requestor */}
          <Section title="Requestor">
            <InfoRow
              icon="person-outline"
              label="Name"
              value={requestorName}
              onPress={passedRequestorCitizenId ? goToResident : undefined}
            />
            <InfoRow icon="finger-print-outline" label="Requestor Code" value={request.rel_requestor} />
            <InfoRow icon="home-outline" label="Purok" value={passedRequestorPurok} isLast />
          </Section>

          {/* Request info */}
          <Section title="Request Information">
            <InfoRow icon="reader-outline" label="Purpose" value={request.rel_purpose} />
            <InfoRow icon={typeMeta.icon} label="Request Type" value={request.rel_type} />
            <InfoRow icon="cash-outline" label="Fee" value={formatCurrency(request.rel_price)} />
            <InfoRow
              icon="calendar-outline"
              label="Date Requested"
              value={formatDateTime(request.rel_dateRequested)}
            />
            <InfoRow
              icon="checkmark-done-outline"
              label="Date Released"
              value={request.rel_dateReleased ? formatDateTime(request.rel_dateReleased) : "Not yet released"}
              isLast
            />
          </Section>

          {/* Actions */}
          <View style={styles.actionsSection}>
            {status === "pending" ? (
              <>
                <TouchableOpacity
                  style={[styles.primaryButton, updating && styles.buttonDisabled]}
                  onPress={confirmApprove}
                  disabled={updating}
                  activeOpacity={0.85}
                >
                  {updating ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryButtonText}>Approve & Release</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.dangerOutlineButton, updating && styles.buttonDisabled]}
                  onPress={confirmReject}
                  disabled={updating}
                  activeOpacity={0.85}
                >
                  <Ionicons name="close-circle-outline" size={18} color="#DC2626" />
                  <Text style={styles.dangerOutlineButtonText}>Reject Request</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.secondaryButton, updating && styles.buttonDisabled]}
                onPress={confirmRevert}
                disabled={updating}
                activeOpacity={0.85}
              >
                {updating ? (
                  <ActivityIndicator color="#4F46E5" size="small" />
                ) : (
                  <>
                    <Ionicons name="arrow-undo-outline" size={16} color="#4F46E5" />
                    <Text style={styles.secondaryButtonText}>Move Back to Pending</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.footerId}>Request ID: {request.id}</Text>
        </ScrollView>
      )}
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
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  centerStateTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
    marginTop: 12,
    textAlign: "center",
  },
  centerStateSubtitle: {
    fontSize: 13,
    color: "#94A3B8",
    marginTop: 10,
  },
  hero: {
    alignItems: "center",
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 24,
    backgroundColor: "#EEF2FF",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  docIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  heroDocName: {
    fontSize: 19,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 14,
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    textAlign: "center",
  },
  statusPillLarge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginTop: 14,
  },
  statusPillLargeText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  section: {
    marginTop: 18,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  sectionBody: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    paddingHorizontal: 14,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 12,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextWrap: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11.5,
    color: "#94A3B8",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
  },
  actionsSection: {
    marginTop: 24,
    paddingHorizontal: 16,
    gap: 12,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: "#4F46E5",
  },
  primaryButtonText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  dangerOutlineButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  dangerOutlineButtonText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#DC2626",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  secondaryButtonText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#4F46E5",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  footerId: {
    fontSize: 11,
    color: "#CBD5E1",
    textAlign: "center",
    marginTop: 20,
  },
});