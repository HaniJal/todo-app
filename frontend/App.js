import { useEffect, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

// The backend runs on port 3001 of the computer.
// - Web browser and iOS simulator: "localhost" is the computer itself.
// - Android emulator: the computer is reachable at 10.0.2.2.
// - Physical phone (Expo Go): replace with your computer's LAN IP,
//   e.g. "http://192.168.1.20:3001".
const API_URL =
  Platform.OS === "android" ? "http://10.0.2.2:3001" : "http://localhost:3001";

export default function App() {
  // The TODO list lives in component state. Add / edit / delete only change
  // this state, so they never send anything to the backend.
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [editIndex, setEditIndex] = useState(null); // null = "Add" mode
  const [message, setMessage] = useState("");

  // Backend requests (only Save / Restore / Clear + first load)

  const loadTodos = async () => {
    const response = await fetch(`${API_URL}/load`);
    const data = await response.json(); // e.g. ["brush teeth", "study for test"]
    setTodos(data);
    return data;
  };

  // When the app first launches, load whatever is stored in Redis.
  useEffect(() => {
    loadTodos().catch(() =>
      setMessage("Could not reach the backend on port 3001.")
    );
  }, []);

  const handleSave = async () => {
    try {
      const response = await fetch(`${API_URL}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(todos), // the request body is the JSON array itself
      });
      const result = await response.json(); // { status: "save successful" }
      setMessage(result.status);
    } catch {
      setMessage("Save failed: backend not reachable.");
    }
  };

  const handleRestore = async () => {
    try {
      const data = await loadTodos();
      cancelEdit();
      setMessage(`Restored ${data.length} item(s) from Redis.`);
    } catch {
      setMessage("Restore failed: backend not reachable.");
    }
  };

  const handleClear = async () => {
    try {
      const response = await fetch(`${API_URL}/clear`);
      const result = await response.json(); 
      setTodos([]);
      cancelEdit();
      setMessage(result.status);
    } catch {
      setMessage("Clear failed: backend not reachable.");
    }
  };

  // Local-only actions (no network requests)

  const cancelEdit = () => {
    setEditIndex(null);
    setText("");
  };

  const handleAddOrEdit = () => {
    const value = text.trim();
    if (!value) return;

    if (editIndex === null) {
      setTodos([...todos, value]);
    } else {
      setTodos(todos.map((item, i) => (i === editIndex ? value : item)));
      setEditIndex(null);
    }
    setText("");
  };

  const startEdit = (index) => {
    setEditIndex(index);
    setText(todos[index]);
  };

  const handleDelete = (index) => {
    setTodos(todos.filter((_, i) => i !== index));

    // Keep edit mode consistent if the list shifts underneath it.
    if (editIndex === index) cancelEdit();
    else if (editIndex !== null && index < editIndex) setEditIndex(editIndex - 1);
  };

  // UI 

  const isEditing = editIndex !== null;

  return (
    <View style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <Text style={styles.title}>TODO List</Text>

        <View style={styles.serverButtons}>
          <ActionButton label="Save" color="#4577e3" onPress={handleSave} />
          <ActionButton label="Restore" color="#4577e3" onPress={handleRestore} />
          <ActionButton label="Clear" color="#4577e3" onPress={handleClear} />
        </View>

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Enter a TODO item"
            onSubmitEditing={handleAddOrEdit}
            returnKeyType="done"
          />
          <ActionButton
            label={isEditing ? "Edit" : "Add"}
            color={isEditing ? "#a2e3ca" : "#0a2256"}
            onPress={handleAddOrEdit}
          />
        </View>

        <FlatList
          data={todos}
          keyExtractor={(_, index) => String(index)}
          ListEmptyComponent={<Text style={styles.empty}>No TODO items yet.</Text>}
          renderItem={({ item, index }) => (
            <View style={[styles.row, editIndex === index && styles.rowEditing]}>
              <Text style={styles.itemText}>{item}</Text>
              <Pressable
                onPress={() => startEdit(index)}
                hitSlop={8}
                accessibilityLabel={`Edit ${item}`}
                style={styles.iconButton}
              >
                <Ionicons name="create-outline" size={22} color="#a2e3ca" />
              </Pressable>
              <Pressable
                onPress={() => handleDelete(index)}
                hitSlop={8}
                accessibilityLabel={`Delete ${item}`}
                style={styles.iconButton}
              >
                <Ionicons name="trash-outline" size={22} color="#dc2626" />
              </Pressable>
            </View>
          )}
        />
      </View>
    </View>
  );
}

function ActionButton({ label, color, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f3f4f6" },
  container: {
    flex: 1,
    padding: 20,
    paddingTop: Platform.OS === "android" ? 64 : 48,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  title: { fontSize: 28, fontWeight: "700", color: "#111827", marginBottom: 28 },
  serverButtons: { flexDirection: "row", gap: 12, marginBottom: 24 },
  message: { color: "#374151", fontStyle: "italic", marginBottom: 10 },
  inputRow: { flexDirection: "row", gap: 12, marginTop: 8, marginBottom: 28 },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  rowEditing: { borderWidth: 2, borderColor: "#a2e3ca" },
  itemText: { flex: 1, fontSize: 16, color: "#111827" },
  iconButton: { marginLeft: 14 },
  empty: { color: "#6b7280", textAlign: "center", marginTop: 20 },
});
