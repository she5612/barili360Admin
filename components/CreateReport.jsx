import { useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// ── Reusable text input ──────────────────────────────────────
export function InputField({ placeholder, value, onChangeText, multiline }) {
  return (
    <View
      style={[
        styles.inputContainer,
        multiline && styles.inputContainerMultiline,
      ]}
    >
      <TextInput
        placeholder={placeholder}
        placeholderTextColor="#aaa"
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
      />
    </View>
  );
}

// ── Reusable dropdown ────────────────────────────────────────
export function DropdownField({ placeholder, options, value, onSelect }) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <TouchableOpacity
        style={styles.inputContainer}
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
      >
        
        <Text style={value ? styles.dropdownText : styles.placeholderText}>
          {value || placeholder}
        </Text>
        <Text style={styles.chevron}>⌄</Text>
      </TouchableOpacity>

      <Modal transparent visible={open} animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setOpen(false)}
          activeOpacity={1}
        >
          <View style={styles.modalBox}>
            <ScrollView>
              {options.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={styles.modalOption}
                  onPress={() => {
                    onSelect(opt);
                    setOpen(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ── Example usage screen ─────────────────────────────────────
export default function CreateReport() {
  const [incidentType, setIncidentType] = useState("");
  const [respondent, setRespondent] = useState("");
  const [relationship, setRelationship] = useState("");
  const [description, setDescription] = useState("");

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.form}
        showsVerticalScrollIndicator={false}
      >
        <DropdownField
          placeholder="Incident Type"
          options={["Assault", "Robbery", "Theft", "Noise Complaint", "Other"]}
          value={incidentType}
          onSelect={setIncidentType}
        />

        <InputField
          placeholder="Respondent's Name"
          value={respondent}
          onChangeText={setRespondent}
        />

        <DropdownField
          placeholder="Relationship to Respondent"
          options={["Neighbor", "Stranger", "Relative", "Coworker", "Other"]}
          value={relationship}
          onSelect={setRelationship}
        />

        <InputField
          placeholder="Provide here the description..."
          value={description}
          onChangeText={setDescription}
          multiline
        />
      </ScrollView>

      {/* CONFIRM BUTTON */}
      <TouchableOpacity style={styles.confirmButton} activeOpacity={0.85}>
        <Text style={styles.confirmText}>CONFIRM</Text>
        <View style={styles.confirmDot} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
  },
  form: {
    paddingTop: 16,
    paddingBottom: 100,
    gap: 12,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 52,
  },
  inputContainerMultiline: {
    height: 140,
    alignItems: "flex-start",
    paddingTop: 14,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#1A1A2E",
  },
  inputMultiline: {
    height: "100%",
  },
  placeholderText: {
    color: "#aaa",
  },
  chevron: {
    fontSize: 18,
    color: "#aaa",
    marginLeft: 8,
  },

  // MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 16,
    maxHeight: 260,
    overflow: "hidden",
  },
  modalOption: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F0F0F0",
  },
  modalOptionText: {
    fontSize: 14,
    color: "#1A1A2E",
  },

  // CONFIRM
  confirmButton: {
    position: "absolute",
    bottom: 24,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#5E00FC",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    gap: 8,
    elevation: 6,
    shadowColor: "#5E00FC",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  confirmText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
    letterSpacing: 1,
  },
  confirmDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#fff",
    opacity: 0.7,
  },
});
