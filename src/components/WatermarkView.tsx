import React from 'react';
import ViewShot from 'react-native-view-shot';
import { View, Text, StyleSheet } from 'react-native';

interface WatermarkProps {
  children: React.ReactNode;
  data: { name: string; time: string };
  viewShotRef: any;
}

export const WatermarkView: React.FC<WatermarkProps> = ({ children, data, viewShotRef }) => (
  <ViewShot ref={viewShotRef} options={{ format: 'jpg', quality: 0.9 }}>
    {children}
    <View style={styles.overlay}>
      <Text style={styles.text}>{data.name}</Text>
      <Text style={styles.text}>{data.time}</Text>
    </View>
  </ViewShot>
);

const styles = StyleSheet.create({ 
    overlay: { position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.5)', padding: 5 },
    text: { color: 'white', fontSize: 12 }
});
