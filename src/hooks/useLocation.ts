import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { calculateDistance } from '../utils/distance';

export const useLocation = (targetLat: number, targetLng: number) => {
  const [data, setData] = useState<{
    lat: number | null;
    lng: number | null;
    distance: number | null;
    canAbsen: boolean;
  }>({ lat: null, lng: null, distance: null, canAbsen: false });

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync();
      const dist = calculateDistance(pos.coords.latitude, pos.coords.longitude, targetLat, targetLng);
      setData({ lat: pos.coords.latitude, lng: pos.coords.longitude, distance: dist, canAbsen: dist < 60 });
    })();
  }, [targetLat, targetLng]);

  return data;
};
