import React, { useEffect, useRef, useState } from "react";
import { Animated, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { supabase } from "../../utils/supabase";

export default function HomeScreen() {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [latest, setLatest] = useState(null);
  const contentPulseAnim = useRef(new Animated.Value(1)).current;
  const contentAnimationRef = useRef(null);

  useEffect(() => {
    if (fetching) {
      // Start pulsing animation for content when fetching
      const contentPulse = () => {
        contentAnimationRef.current = Animated.sequence([
          Animated.timing(contentPulseAnim, {
            toValue: 0.95,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(contentPulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]);
        contentAnimationRef.current.start(({ finished }) => {
          if (finished && fetching) {
            contentPulse();
          }
        });
      };
      contentPulse();
    } else {
      // Stop animations and reset to normal size when not fetching
      if (contentAnimationRef.current) {
        contentAnimationRef.current.stop();
      }
      
      Animated.timing(contentPulseAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }

    // Cleanup function to stop animations when component unmounts
    return () => {
      if (contentAnimationRef.current) {
        contentAnimationRef.current.stop();
      }
    };
  }, [fetching]);

  async function createRequest() {
    setLoading(true);
    try {
      await supabase.from("screenshot_requests").insert([{ processed: false }]);
      await pollLatest();
    } catch (error) {
      console.error('Error creating request:', error);
    } finally {
      setLoading(false);
    }
  }

  async function pollLatest() {
    setFetching(true);
    try {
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
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      // Ensure fetching is always set to false
      setFetching(false);
      setRefreshing(false);
    }
  }

  const handleRefresh = () => {
    setRefreshing(true);
    pollLatest();
  };

  useEffect(() => {
    pollLatest();
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#fff"
            colors={["#fff"]}
          />
        }
      >
        {!latest && (
          <View style={styles.noDataWrapper}>
            <Text style={styles.noDataText}>📸</Text>
            <Text style={styles.noDataSubtext}>No screenshots yet</Text>
            <Text style={styles.noDataHint}>Tap the camera button below to take your first screenshot</Text>
          </View>
        )}
        {latest && (
          <Animated.View style={[styles.contentWrapper, { transform: [{ scale: contentPulseAnim }] }]}>
            <Animated.Image 
              source={{ uri: latest.url }} 
              style={[styles.image, { opacity: fetching ? 0.7 : 1 }]} 
            />
            <Animated.ScrollView 
              style={[styles.answerScrollWrapper, { opacity: fetching ? 0.7 : 1 }]} 
              nestedScrollEnabled={true}
            >
              <Text style={styles.answer}>{latest.answer}</Text>
            </Animated.ScrollView>
          </Animated.View>
        )}
      </ScrollView>
      <View style={styles.bottomBar}>
        <TouchableOpacity 
          style={styles.captureButtonWrapper} 
          onPress={createRequest}
          disabled={loading || fetching}
        >
          <View style={[styles.captureButton, (loading || fetching) && styles.captureButtonDisabled]} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#181818"
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 60,
    paddingBottom: 140,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  contentWrapper: {
    alignItems: "center",
    width: "100%",
  },
  noDataWrapper: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  noDataText: {
    fontSize: 64,
    marginBottom: 20,
  },
  noDataSubtext: {
    fontSize: 24,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 10,
    textAlign: "center",
  },
  noDataHint: {
    fontSize: 16,
    color: "#aaa",
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },
  bottomBar: {
    position: "absolute",
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  captureButtonWrapper: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: "#fff",
    backgroundColor: "#333",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  image: {
    width: 320,
    height: 240,
    resizeMode: "contain",
    marginVertical: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#555",
    backgroundColor: "#111"
  },
  answerScrollWrapper: {
    maxHeight: 200,
    width: 320,
    backgroundColor: "#222",
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#444",
  },
  answer: {
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 22,
    textAlign: "left",
    color: "#fff",
  },
});