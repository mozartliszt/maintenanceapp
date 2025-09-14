import { useEffect, useState } from "react";
import { FlatList, Image, StyleSheet, Text, View } from "react-native";
import { supabase } from "./supabase";

export default function HistoryScreen() {
  const [items, setItems] = useState([]);

  async function loadHistory() {
    const { data } = await supabase
      .from("screenshots")
      .select("id, file_path, captured_at, llm_requests(id, llm_responses(answer))")
      .order("captured_at", { ascending: false });

    const mapped = data.map((s) => ({
      id: s.id,
      url: s.file_path,
      answer: s.llm_requests?.[0]?.llm_responses?.[0]?.answer || "Waiting...",
      captured_at: s.captured_at,
    }));
    setItems(mapped);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Image source={{ uri: item.url }} style={styles.image} />
          <Text style={styles.date}>{new Date(item.captured_at).toLocaleString()}</Text>
          <Text style={styles.answer}>{item.answer}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { padding: 10, borderBottomWidth: 1, borderColor: "#ccc" },
  image: { width: "100%", height: 200, resizeMode: "contain", marginBottom: 10 },
  date: { fontSize: 12, color: "#666" },
  answer: { fontSize: 14, marginTop: 5 },
});
