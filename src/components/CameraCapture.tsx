import React, { useRef } from "react";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Button, View, StyleSheet } from "react-native";

export const CameraCapture = ({ onCapture }: { onCapture: (photo: any) => void }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  if (!permission) return <View />;
  if (!permission.granted)
    return <Button title="Request Camera" onPress={requestPermission} />;

  return (
    <CameraView style={styles.camera} ref={cameraRef}>
      <Button
        title="Snap"
        onPress={async () => {
          const photo = await cameraRef.current?.takePictureAsync();
          onCapture(photo);
        }}
      />
    </CameraView>
  );
};

const styles = StyleSheet.create({ camera: { flex: 1 } });
