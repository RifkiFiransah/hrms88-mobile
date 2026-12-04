import React from 'react';
import { Modal, ActivityIndicator, View, Text, StyleSheet } from 'react-native';

interface Props {
  visible: boolean;
  message?: string;
}

export const LoadingOverlay = ({ visible, message }: Props) => (
  <Modal transparent visible={visible} animationType="fade">
    <View style={styles.container}>
      <View style={styles.box}>
        <ActivityIndicator size="large" color="#3B82F6" />
        {message ? <Text style={styles.text}>{message}</Text> : null}
      </View>
    </View>
  </Modal>
);

export default LoadingOverlay;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  box: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  text: {
    color: '#E2E8F0',
    fontSize: 14,
    marginTop: 8,
  },
});
