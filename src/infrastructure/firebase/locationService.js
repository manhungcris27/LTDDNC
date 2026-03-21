import * as Location from "expo-location";
import { getDatabase, ref, set, onValue } from "firebase/database";

const DISTANCE_THRESHOLD = 10; // mét

// 📍 tính khoảng cách (Haversine)
const getDistance = (loc1, loc2) => {
  const R = 6371e3;
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(loc2.latitude - loc1.latitude);
  const dLon = toRad(loc2.longitude - loc1.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(loc1.latitude)) *
      Math.cos(toRad(loc2.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

// 📍 Theo dõi vị trí + update Firebase
export const watchUserLocation = async (userId, callback) => {
  let lastLocation = null;

  let { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    console.log("Permission denied");
    return;
  }

  const subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      distanceInterval: 1,
    },
    (loc) => {
      const newLocation = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      };

      // 👉 chỉ gửi nếu >10m
      if (
        !lastLocation ||
        getDistance(lastLocation, newLocation) > DISTANCE_THRESHOLD
      ) {
        lastLocation = newLocation;

        const db = getDatabase();
        set(ref(db, `locations/${userId}`), newLocation);

        callback(newLocation);
      }
    }
  );

  return subscription; // 🔥 để cleanup
};

// 👥 Lắng nghe tất cả user
export const listenToUsers = (callback) => {
  const db = getDatabase();
  const locationRef = ref(db, "locations");

  const unsubscribe = onValue(locationRef, (snapshot) => {
    const data = snapshot.val();
    callback(data || {});
  });

  return unsubscribe; // 🔥 cleanup
};