import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface InfoCardProps {
  title: string;
  value: string | number;
  subtext?: string;
}

export const InfoCard: React.FC<InfoCardProps> = ({ title, value, subtext }) => (
  <View style={styles.card}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.value}>{value}</Text>
    {subtext && <Text style={styles.subtext}>{subtext}</Text>}
  </View>
);

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 8, backgroundColor: '#f9f9f9', margin: 8, borderWidth: 1, borderColor: '#eee' },
  title: { fontSize: 12, color: '#666' },
  value: { fontSize: 16, fontWeight: 'bold', marginVertical: 4 },
  subtext: { fontSize: 10, color: '#999' }
});
