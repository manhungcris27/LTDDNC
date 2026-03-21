import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { getDatabase, ref, remove } from "firebase/database";

// 🔥 import service
import {
  watchUserLocation,
  listenToUsers,
} from "../../../infrastructure/firebase/locationService";

const MapScreen = () => {
  const [myLocation, setMyLocation] = useState(null);
  const [users, setUsers] = useState({});
  const [path, setPath] = useState([]);

  // ✅ userId cố định, không tạo lại mỗi lần render
  const [userId] = useState(
    () => "user_" + Math.floor(Math.random() * 10000)
  );

  // ✅ dùng ref để cleanup biết đúng userId
  const userIdRef = useRef(userId);

  useEffect(() => {
    let locationSub;

    // 📍 theo dõi vị trí mình
    watchUserLocation(userIdRef.current, (loc) => {
      setMyLocation(loc);
      setPath((prev) => [...prev, loc]); // lưu đường đi
    }).then((sub) => (locationSub = sub));

    // 👥 lắng nghe user khác
    const unsubscribe = listenToUsers(setUsers);

    // 🔥 cleanup: dừng GPS + unsubscribe + xóa location khỏi Firebase
    return () => {
      locationSub?.remove();
      unsubscribe();

      // ✅ xóa data user khỏi Firebase khi thoát
      const db = getDatabase();
      remove(ref(db, `locations/${userIdRef.current}`));
    };
  }, []);

  // ⏳ loading
  if (!myLocation) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          ...myLocation,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        // ✅ bỏ showsUserLocation để tránh chồng với Marker "Me"
      >
        {/* 📍 marker của mình */}
        <Marker coordinate={myLocation} title="Me" pinColor="blue" />

        {/* 👥 marker người khác */}
        {Object.entries(users).map(([id, loc]) => {
          if (id === userId) return null;

          return <Marker key={id} coordinate={loc} title={id} />;
        })}

        {/* 🛣️ đường đi */}
        <Polyline
          coordinates={path}
          strokeWidth={4}
          strokeColor="#38BDF8"
        />
      </MapView>
    </View>
  );
};

export default MapScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});