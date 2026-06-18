import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

// ── Age Profile ──────────────────────────────────────────
export function AgeProfile() {
  const data = [
    { label: "13-24", value: 34, color: "#5E00FC" },
    { label: "25-59", value: 17, color: "#F59E0B" },
    { label: "60+", value: 49, color: "#CBD5E1" },
  ];

  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <View style={ageStyles.ageCard}>
      <Text style={ageStyles.cardTitle}>Age Profile</Text>

      <View style={ageStyles.donutWrap}>
        <View style={[ageStyles.arc, { borderColor: "#CBD5E1" }]} />
        <View
          style={[
            ageStyles.arc,
            {
              borderColor: "transparent",
              borderTopColor: "#F59E0B",
              borderRightColor: "#F59E0B",
              transform: [{ rotate: "120deg" }],
            },
          ]}
        />
        <View
          style={[
            ageStyles.arc,
            {
              borderColor: "transparent",
              borderTopColor: "#5E00FC",
              transform: [{ rotate: "240deg" }],
            },
          ]}
        />
        <View style={ageStyles.hole}>
          <Text style={ageStyles.holeNum}>{total}</Text>
          <Text style={ageStyles.holeLabel}>Pop.</Text>
        </View>
      </View>

      <View style={ageStyles.legend}>
        {data.map((d, i) => (
          <View key={i} style={ageStyles.legendItem}>
            <View style={[ageStyles.legendDot, { backgroundColor: d.color }]} />
            <Text style={ageStyles.legendText}>{d.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const ageStyles = StyleSheet.create({
  ageCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    alignItems: "center",
    gap: 10,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1A1A2E",
    alignSelf: "center",
  },
  donutWrap: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: "center",
    justifyContent: "center",
  },
  arc: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 22,
    borderColor: "#CBD5E1",
  },
  hole: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  holeNum: { fontSize: 16, fontWeight: "900", color: "#1A1A2E" },
  holeLabel: { fontSize: 9, fontWeight: "600", color: "#9CA3AF" },
  legend: { flexDirection: "row", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: "#9CA3AF", fontWeight: "600" },
});

// ── Stat Card ────────────────────────────────────────────
export function StatCard({ icon, label, value, color, dot }) {
  return (
    <View style={[statStyles.card, { borderLeftColor: color }]}>
      <View style={[statStyles.iconBox, { backgroundColor: color + "20" }]}>
        <Text style={statStyles.icon}>{icon}</Text>
      </View>
      <View style={statStyles.textBlock}>
        <Text style={statStyles.label}>{label}</Text>
        <Text style={[statStyles.value, { color }]}>{value}</Text>
      </View>
      <View style={[statStyles.dot, { backgroundColor: color }]}>
        <Text style={statStyles.dotText}>{dot}</Text>
      </View>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    gap: 8,
    borderLeftWidth: 4,
    borderLeftColor: "transparent",
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: 16 },
  textBlock: { flex: 1 },
  label: { fontSize: 10, color: "#9CA3AF", fontWeight: "600" },
  value: { fontSize: 18, fontWeight: "900", marginTop: 1 },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  dotText: { fontSize: 10, fontWeight: "800", color: "#FFFFFF" },
});

// ── Gender Bars ──────────────────────────────────────────
export function GenderBars({ male = 917, female = 881 }) {
  const total = male + female;
  const mPct = Math.round((male / total) * 100);
  const fPct = Math.round((female / total) * 100);

  return (
    <View style={genderStyles.card}>
      {[
        {
          icon: "♀",
          label: "Female",
          value: female,
          pct: fPct,
          color: "#E11D48",
        },
        { icon: "♂", label: "Male", value: male, pct: mPct, color: "#0EA5E9" },
      ].map((r) => (
        <View key={r.label} style={genderStyles.row}>
          <Text style={[genderStyles.icon, { color: r.color }]}>{r.icon}</Text>
          <View style={genderStyles.barWrap}>
            <View style={genderStyles.barBg}>
              <View
                style={[
                  genderStyles.barFill,
                  { width: `${r.pct}%`, backgroundColor: r.color },
                ]}
              />
            </View>
            <Text style={genderStyles.stat}>
              {r.label} :{" "}
              <Text style={{ color: r.color, fontWeight: "800" }}>
                {r.value.toLocaleString()} ({r.pct}%)
              </Text>
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const genderStyles = StyleSheet.create({
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 14, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  icon: { fontSize: 18, width: 20, textAlign: "center" },
  barWrap: { flex: 1, gap: 4 },
  barBg: {
    height: 6,
    backgroundColor: "#F0EEF8",
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 3 },
  stat: { fontSize: 11, fontWeight: "600", color: "#1A1A2E" },
});

// ── Resident Count ───────────────────────────────────────
export function ResidentCount({ count = 1798 }) {
  return (
    <View style={resStyles.card}>
      <Text style={resStyles.icon}>👥</Text>
      <Text style={resStyles.label}>Residents: </Text>
      <Text style={resStyles.num}>{count.toLocaleString()}</Text>
    </View>
  );
}

const resStyles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 88,
  },
  icon: { fontSize: 20 },
  num: { fontSize: 16, fontWeight: "900", color: "#5E00FC" },
  label: { fontSize: 12, fontWeight: "600", color: "#1A1A2E" },
});

// ── Quick Access ─────────────────────────────────────────
export function QuickAccess({ navigation }) {
  const ACTIONS = [
    { icon: "📁", label: "Requests", screen: "ManageRequest" },
    { icon: "📰", label: "Brgy News", screen: "News" },
    { icon: "📋", label: "Reports", screen: "Reports" },
    { icon: "👥", label: "Residents", screen: "Residents" },
    { icon: "🚨", label: "Emergency", screen: null },
    { icon: "🏛", label: "Brgy Officials", screen: "BarangayOfficials" },
  ];

  return (
    <View style={qaStyles.card}>
      <Text style={qaStyles.title}>Quick Access</Text>
      <View style={qaStyles.grid}>
        {ACTIONS.map((a) => (
          <TouchableOpacity
            key={a.label}
            style={qaStyles.box}
            activeOpacity={0.75}
            onPress={() => a.screen && navigation?.navigate(a.screen)}
          >
            <View style={qaStyles.iconWrap}>
              <Text style={qaStyles.icon}>{a.icon}</Text>
            </View>
            <Text style={qaStyles.label} numberOfLines={2} adjustsFontSizeToFit>
              {a.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const qaStyles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1A1A2E",
    marginBottom: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
  },
  box: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#F0EEF8",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 8,
    minWidth: "30%",
    maxWidth: "31%",
    flex: 1,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#F9F8FF",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: 28 },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1A1A2E",
    textAlign: "center",
  },
});
