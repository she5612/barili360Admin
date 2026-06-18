import { StyleSheet, Text, TouchableOpacity, View } from "react-native";


const PURPLE = "#6C47FF";

const NAV_ITEMS = [
  { key: "home",          label: "Home",          icon: "⌂",  screen: "Dashboard"   },
  { key: "notifications", label: "Notifications", icon: "🔔", screen: "MyRequests"  },
  { key: "saved",         label: "News",          icon: "📰", screen: "News"        },
  { key: "settings",      label: "Settings",      icon: "⚙",  screen: "Settings"    },
];

export default function BotNavBar({ navigation, activeKey = "home" }) {
  return (
    <View style={styles.navBar}>
      {NAV_ITEMS.map((item) => {
        const isActive = activeKey === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.navItem}
            onPress={() => {
              if (item.screen && !isActive) {
                navigation.navigate(item.screen);
              }
            }}
            activeOpacity={0.7}
          >
            {isActive && <View style={styles.navActivePill} />}
            <Text style={[styles.navIcon, isActive && styles.navIconActive]}>
              {item.icon}
            </Text>
            <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: 22,
    paddingTop: 8,
    elevation: 20,
    shadowColor: PURPLE,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    paddingTop: 4,
    position: "relative",
  },
  navActivePill: {
    position: "absolute",
    top: -8,
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: PURPLE,
  },
  navIcon:        { fontSize: 22, color: "#C0C0D0" },
  navIconActive:  { color: PURPLE },
  navLabel:       { fontSize: 10, marginTop: 3, color: "#C0C0D0" },
  navLabelActive: { color: PURPLE, fontWeight: "700" },
});