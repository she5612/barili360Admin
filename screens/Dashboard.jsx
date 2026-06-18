import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AgeProfile,
  GenderBars,
  ResidentCount,
  StatCard,
  QuickAccess
} from "../components/ReuseDash";
import { auth, db } from "../firebase/firebase";

export default function AdminDashboard({ navigation }) {
  const [userData, setUserData] = useState({
    fname: "Captain",
    designation: "Welcome Back",
  });

  const user = auth.currentUser;
  const capitalize = (str) => {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  useEffect(() => {
    const fetchUser = async () => {
      if (!user) return;
      const snap = await getDoc(
        doc(db, "bolocboloc", "bolocboloc", "users", user.uid),
      );
      if (snap.exists()) {
        const d = snap.data();
        setUserData({
          fname: d.user_fname,
          designation: d.user_designation,
        });
      }
    };
    fetchUser();
  }, []);

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Image
              source={require("../assets/images/headboy.jpg")}
              style={styles.avatar}
              resizeMode="cover"
            />
            <View>
              <Text style={styles.greeting}>Hi, {userData.fname}!</Text>
              <Text style={styles.designation}>
                {capitalize(userData.designation)}
              </Text>
            </View>
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>Dashboard Overview</Text>

        {/* Row 1 */}
        <View style={styles.row1}>
          <View style={styles.leftCol}>
            <AgeProfile />
            <GenderBars />
          </View>
          <View style={styles.rightCol}>
            <View style={styles.rightCol}>
              <StatCard
                icon="📄"
                label="New Requests"
                value={8}
                color="#5E00FC"
                dot={8}
              />
              <StatCard
                icon="⏳"
                label="Pending Reports"
                value={10}
                color="#F59E0B"
                dot={10}
              />
              <StatCard
                icon="🔄"
                label="Ongoing Reports"
                value={4}
                color="#0D9488"
                dot={4}
              />
              <ResidentCount />
            </View>
          </View>
        </View>
        {/* Quick Access */}
        <QuickAccess navigation={navigation} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F4F6FB",
  },
  header: {
    backgroundColor: "#FFFFFF",
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderRadius: 25,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#5E00FC",
  },
  greeting: {
    fontSize: 22,
    fontWeight: "900",
    color: "#1A1A2E",
  },
  designation: {
    fontSize: 11,
    color: "#5E00FC",
    fontWeight: "600",
    marginTop: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 16,
    color: "#1A1A2E",
  },
  row1: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 10,
  },
  leftCol: {
    flex: 1,
    gap: 7,
  },
  rightCol: {
    flex: 1,
    gap: 7,
  },
});