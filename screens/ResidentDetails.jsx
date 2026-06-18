/**
 * ResidentDetails.jsx
 *
 * Full profile screen for a single resident.
 * Opened via: navigation.navigate("ResidentDetails", { residentId: citizen.id })
 * (already wired up in Residents.jsx's three-dot button and row tap)
 *
 * Register it in AppStack.js:
 *   import ResidentDetails from "../screens/ResidentDetails";
 *   <Stack.Screen name="ResidentDetails" component={ResidentDetails} />
 */

import { Ionicons } from "@expo/vector-icons";
import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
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

const calculateAge = (birthdate) => {
  if (!birthdate) return "—";
  const birthDateObj = birthdate.toDate ? birthdate.toDate() : new Date(birthdate);
  if (Number.isNaN(birthDateObj.getTime())) return "—";

  const today = new Date();
  let age = today.getFullYear() - birthDateObj.getFullYear();
  const monthDiff = today.getMonth() - birthDateObj.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDateObj.getDate())) {
    age -= 1;
  }
  return age;
};

const formatDate = (timestamp) => {
  if (!timestamp) return "—";
  const dateObj = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (Number.isNaN(dateObj.getTime())) return "—";
  return dateObj.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};

const getFullName = (citizen) => {
  const middleInitial = citizen.cit_mname ? `${citizen.cit_mname.charAt(0)}.` : "";
  const parts = [citizen.cit_fname, middleInitial, citizen.cit_lname, citizen.cit_extname].filter(
    Boolean
  );
  return parts.join(" ") || "Unnamed Resident";
};

const getInitials = (citizen) => {
  const first = citizen.cit_fname ? citizen.cit_fname.charAt(0).toUpperCase() : "";
  const last = citizen.cit_lname ? citizen.cit_lname.charAt(0).toUpperCase() : "";
  return first + last || "?";
};

const getAvatarPalette = (gender) => {
  if (gender === "Male") return { bg: "#DBEAFE", text: "#2563EB" };
  if (gender === "Female") return { bg: "#FCE7F3", text: "#DB2777" };
  return { bg: "#E2E8F0", text: "#475569" };
};

const formatIncome = (income) => {
  if (!income) return "Not specified";
  const str = income.toString().trim();
  return str.startsWith("₱") ? str : `₱${str}`;
};

const getArrayItemLabel = (item) => {
  if (typeof item === "string") return item;
  if (item && typeof item === "object") return item.name || item.label || item.title || "—";
  return String(item);
};

// Family entries might be stored as plain strings or as objects — handle both.
const getFamilyMemberDisplay = (member) => {
  if (typeof member === "string") return { name: member, relation: "" };
  const name =
    member.name || [member.fname, member.lname].filter(Boolean).join(" ") || "Family member";
  const relation = member.relationship || member.relation || "";
  return { name, relation };
};

// ---------------------------------------------------------------------------
// Small reusable pieces
// ---------------------------------------------------------------------------

const StatusChip = ({ icon, label, color, bg }) => (
  <View style={[styles.statusChip, { backgroundColor: bg }]}>
    <Ionicons name={icon} size={13} color={color} />
    <Text style={[styles.statusChipText, { color }]}>{label}</Text>
  </View>
);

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

const Chip = ({ label }) => (
  <View style={styles.chip}>
    <Text style={styles.chipText}>{label}</Text>
  </View>
);

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function ResidentDetails({ navigation, route }) {
  const residentId = route?.params?.residentId;

  const [citizen, setCitizen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!residentId) {
      setError("No resident was selected.");
      setLoading(false);
      return;
    }

    setLoading(true);
    const residentRef = doc(db, "bolocboloc", "bolocboloc", "citizens", residentId);

    const unsubscribe = onSnapshot(
      residentRef,
      (snap) => {
        if (snap.exists()) {
          setCitizen({ id: snap.id, ...snap.data() });
          setError(null);
        } else {
          setCitizen(null);
          setError("This resident record could not be found.");
        }
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching resident:", err);
        setError("Failed to load this resident. Check your connection and try again.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [residentId]);

  const handleCall = () => {
    if (citizen?.cit_contact_num) Linking.openURL(`tel:${citizen.cit_contact_num}`);
  };

  const handleEmail = () => {
    if (citizen?.cit_email) Linking.openURL(`mailto:${citizen.cit_email}`);
  };

  const handleEdit = () => {
    // TODO: build an EditResident screen and navigate there instead.
    Alert.alert("Coming soon", "Editing resident details will be available in a future update.");
  };

  const involvement = Array.isArray(citizen?.cit_brgy_involvement) ? citizen.cit_brgy_involvement : [];
  const skills = Array.isArray(citizen?.cit_skills) ? citizen.cit_skills : [];
  const family = Array.isArray(citizen?.cit_family) ? citizen.cit_family : [];

  const avatarPalette = citizen ? getAvatarPalette(citizen.cit_gender) : { bg: "#E2E8F0", text: "#475569" };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resident Profile</Text>
        <TouchableOpacity style={styles.headerButton} onPress={handleEdit}>
          <Ionicons name="create-outline" size={20} color="#1E293B" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.centerStateSubtitle}>Loading resident...</Text>
        </View>
      ) : error || !citizen ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={40} color="#CBD5E1" />
          <Text style={styles.centerStateTitle}>{error || "Resident not found"}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Hero */}
          <View style={styles.hero}>
            {citizen.cit_pic ? (
              <Image source={{ uri: citizen.cit_pic }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarFallback, { backgroundColor: avatarPalette.bg }]}>
                <Text style={[styles.avatarFallbackText, { color: avatarPalette.text }]}>
                  {getInitials(citizen)}
                </Text>
              </View>
            )}

            <Text style={styles.heroName}>{getFullName(citizen)}</Text>
            <Text style={styles.heroSubtitle}>
              {citizen.cit_purok || "No purok"} · {calculateAge(citizen.cit_birthdate)} yrs ·{" "}
              {citizen.cit_gender || "—"}
            </Text>

            {(citizen.cit_voter || citizen.cit_4ps_member || citizen.cit_pwd_member) && (
              <View style={styles.badgeRow}>
                {citizen.cit_voter ? (
                  <StatusChip
                    icon="checkmark-circle"
                    label="Registered Voter"
                    color="#16A34A"
                    bg="#F0FDF4"
                  />
                ) : null}
                {citizen.cit_4ps_member ? (
                  <StatusChip icon="people" label="4Ps Member" color="#7C3AED" bg="#F5F3FF" />
                ) : null}
                {citizen.cit_pwd_member ? (
                  <StatusChip icon="accessibility" label="PWD Member" color="#2563EB" bg="#EFF6FF" />
                ) : null}
              </View>
            )}
          </View>

          {/* Contact */}
          <Section title="Contact Information">
            <InfoRow
              icon="call-outline"
              label="Contact Number"
              value={citizen.cit_contact_num}
              onPress={citizen.cit_contact_num ? handleCall : undefined}
            />
            <InfoRow
              icon="mail-outline"
              label="Email Address"
              value={citizen.cit_email}
              onPress={citizen.cit_email ? handleEmail : undefined}
              isLast
            />
          </Section>

          {/* Personal */}
          <Section title="Personal Information">
            <InfoRow icon="calendar-outline" label="Birthdate" value={formatDate(citizen.cit_birthdate)} />
            <InfoRow icon="heart-outline" label="Civil Status" value={citizen.cit_marital_status} />
            <InfoRow icon="flag-outline" label="Citizenship" value={citizen.cit_citizenship} />
            <InfoRow icon="sparkles-outline" label="Religion" value={citizen.cit_religion} />
            <InfoRow icon="water-outline" label="Blood Type" value={citizen.cit_blood_type} isLast />
          </Section>

          {/* Government & Programs */}
          <Section title="Government & Programs">
            <InfoRow icon="card-outline" label="PhilSys ID" value={citizen.cit_philsys || "Not provided"} />
            <InfoRow
              icon="checkmark-done-outline"
              label="Registered Voter"
              value={citizen.cit_voter ? "Yes" : "No"}
              valueColor={citizen.cit_voter ? "#16A34A" : undefined}
            />
            <InfoRow
              icon="people-outline"
              label="4Ps Member"
              value={citizen.cit_4ps_member ? "Yes" : "No"}
              valueColor={citizen.cit_4ps_member ? "#7C3AED" : undefined}
            />
            <InfoRow
              icon="accessibility-outline"
              label="PWD Member"
              value={citizen.cit_pwd_member ? "Yes" : "No"}
              valueColor={citizen.cit_pwd_member ? "#2563EB" : undefined}
              isLast
            />
          </Section>

          {/* Livelihood & Education */}
          <Section title="Livelihood & Education">
            <InfoRow icon="briefcase-outline" label="Occupation" value={citizen.cit_job || "Not specified"} />
            <InfoRow icon="cash-outline" label="Monthly Income" value={formatIncome(citizen.cit_monthly_income)} />
            <InfoRow
              icon="school-outline"
              label="Educational Attainment"
              value={citizen.cit_education || "Not specified"}
              isLast
            />
          </Section>

          {/* Barangay Involvement */}
          {involvement.length > 0 && (
            <Section title="Barangay Involvement">
              <View style={styles.chipsWrap}>
                {involvement.map((item, idx) => (
                  <Chip key={idx} label={getArrayItemLabel(item)} />
                ))}
              </View>
            </Section>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <Section title="Skills">
              <View style={styles.chipsWrap}>
                {skills.map((item, idx) => (
                  <Chip key={idx} label={getArrayItemLabel(item)} />
                ))}
              </View>
            </Section>
          )}

          {/* Family Members */}
          {family.length > 0 && (
            <Section title="Family Members">
              {family.map((member, idx) => {
                const { name, relation } = getFamilyMemberDisplay(member);
                return (
                  <View
                    key={idx}
                    style={[styles.infoRow, idx === family.length - 1 && styles.infoRowLast]}
                  >
                    <View style={styles.infoIconWrap}>
                      <Ionicons name="person-outline" size={16} color="#64748B" />
                    </View>
                    <View style={styles.infoTextWrap}>
                      <Text style={styles.infoValue}>{name}</Text>
                      {relation ? <Text style={styles.infoLabel}>{relation}</Text> : null}
                    </View>
                  </View>
                );
              })}
            </Section>
          )}

          <Text style={styles.footerId}>Resident ID: {citizen.id}</Text>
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
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  avatarFallback: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  avatarFallbackText: {
    fontSize: 26,
    fontWeight: "700",
  },
  heroName: {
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
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  statusChipText: {
    fontSize: 11.5,
    fontWeight: "600",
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
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingVertical: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  chipText: {
    fontSize: 12.5,
    color: "#475569",
    fontWeight: "500",
  },
  footerId: {
    fontSize: 11,
    color: "#CBD5E1",
    textAlign: "center",
    marginTop: 20,
  },
});