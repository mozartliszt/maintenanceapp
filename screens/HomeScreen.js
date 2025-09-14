import { useEffect, useState } from "react";
import { ActivityIndicator, Button, Image, StyleSheet, Text, View } from "react-native";
import { supabase } from "./supabase";

export default function HomeScreen() {
  const [loading, setLoading] = useState(false);
  const [latest, setLatest] = useState(null);

  async function createRequest() {
    setLoading(true);
    await supabase.from("screenshot_requests").insert([{ requested: true }]);
    pollLatest();
  }

  async function pollLatest() {
    setLoading(true);
    const { data } = await supabase
      .from("screenshots")
      .select("id, file_path, captured_at, llm_requests(id, llm_responses(answer))")
      .order("captured_at", { ascending: false })
      .limit(1);

    if (data && data.length > 0) {
      const screenshot = data[0];
      const answer =
        screenshot.llm_requests?.[0]?.llm_responses?.[0]?.answer || "Waiting for answer...";
      setLatest({ url: screenshot.file_path, answer });
    }
    setLoading(false);
  }

  useEffect(() => {
    pollLatest();
  }, []);

  return (
    <View style={styles.container}>
      <Button title="Request Screenshot" onPress={createRequest} />
      {loading && <ActivityIndicator style={{ marginTop: 20 }} />}
      {latest && (
        <View style={{ marginTop: 20 }}>
          <Image source={{ uri: latest.url }} style={styles.image} />
          <Text style={styles.answer}>{latest.answer}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  image: { width: 300, height: 200, resizeMode: "contain", marginVertical: 20 },
  answer: { fontSize: 16, fontWeight: "500", textAlign: "center" },
});
