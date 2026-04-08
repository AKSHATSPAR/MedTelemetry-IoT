import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { collection, getDocs, deleteDoc, doc, query, orderBy, limit } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const FILTERS = [
  { key: 'all', label: 'All', icon: '' },
  { key: 'fall', label: 'Falls', icon: '🚨' },
  { key: 'hr', label: 'Heart', icon: '💓' },
  { key: 'temp', label: 'Temp', icon: '🌡️' },
];

const ALERT_META = {
  fall: { icon: '🚨', bg: 'rgba(255,23,68,0.15)', title: 'Fall Detected', desc: 'Patient experienced a fall event' },
  hr:   { icon: '💓', bg: 'rgba(255,215,64,0.15)', title: 'Heart Rate Anomaly', desc: 'Abnormal BPM detected' },
  temp: { icon: '🌡️', bg: 'rgba(255,152,0,0.15)', title: 'Temperature Alert', desc: 'Temperature outside safe range' },
};

export default function HistoryScreen() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const user = auth.currentUser;
  const alertsRef = collection(db, 'users', user.uid, 'alerts');

  useEffect(() => { loadAlerts(); }, []);

  const loadAlerts = async () => {
    try {
      const snap = await getDocs(query(alertsRef, orderBy('timestamp', 'desc'), limit(100)));
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      setAlerts(list);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  };

  const clearAll = () => {
    Alert.alert('Clear History', 'Delete all alert records? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: async () => {
        const snap = await getDocs(alertsRef);
        const dels = [];
        snap.forEach(d => dels.push(deleteDoc(doc(db, 'users', user.uid, 'alerts', d.id))));
        await Promise.all(dels);
        setAlerts([]);
      }},
    ]);
  };

  const filtered = filter === 'all' ? alerts : alerts.filter(a => a.type === filter);
  const stats = {
    total: alerts.length,
    falls: alerts.filter(a => a.type === 'fall').length,
    hr: alerts.filter(a => a.type === 'hr').length,
    temp: alerts.filter(a => a.type === 'temp').length,
  };

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color="#00d4ff" /></View>;
  }

  return (
    <ScrollView style={s.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00d4ff" />}>

      {/* Stats Row */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.statsRow} contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}>
        <View style={s.stat}><Text style={[s.statVal, { color: '#00d4ff' }]}>{stats.total}</Text><Text style={s.statLabel}>Total</Text></View>
        <View style={s.stat}><Text style={[s.statVal, { color: '#ff1744' }]}>{stats.falls}</Text><Text style={s.statLabel}>Falls</Text></View>
        <View style={s.stat}><Text style={[s.statVal, { color: '#ffd740' }]}>{stats.hr}</Text><Text style={s.statLabel}>HR</Text></View>
        <View style={s.stat}><Text style={[s.statVal, { color: '#ff9800' }]}>{stats.temp}</Text><Text style={s.statLabel}>Temp</Text></View>
      </ScrollView>

      {/* Filters */}
      <View style={s.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f.key} style={[s.filterBtn, filter === f.key && s.filterActive]} onPress={() => setFilter(f.key)}>
            <Text style={[s.filterText, filter === f.key && s.filterTextActive]}>{f.icon} {f.label}</Text>
          </TouchableOpacity>
        ))}
        {alerts.length > 0 && (
          <TouchableOpacity style={s.clearBtn} onPress={clearAll}>
            <Text style={s.clearText}>🗑</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* List */}
      {filtered.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>📋</Text>
          <Text style={s.emptyTitle}>No Alerts</Text>
          <Text style={s.emptyDesc}>Alerts appear when falls, HR anomalies, or temperature risks are detected.</Text>
        </View>
      ) : (
        filtered.map(a => {
          const meta = ALERT_META[a.type] || { icon: 'ℹ️', bg: 'rgba(0,212,255,0.1)', title: 'Alert', desc: a.type };
          const time = a.timestamp?.toDate ? a.timestamp.toDate().toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : '—';
          return (
            <View key={a.id} style={s.item}>
              <View style={[s.itemIcon, { backgroundColor: meta.bg }]}>
                <Text style={{ fontSize: 18 }}>{meta.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitle}>{meta.title}</Text>
                <Text style={s.itemDesc}>{meta.desc}</Text>
              </View>
              <Text style={s.itemTime}>{time}</Text>
            </View>
          );
        })
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060b18' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#060b18' },
  statsRow: { marginTop: 12, marginBottom: 16 },
  stat: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  statVal: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 10, color: 'rgba(232,240,254,0.4)', letterSpacing: 0.8, marginTop: 4, textTransform: 'uppercase' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 16, alignItems: 'center' },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  filterActive: { borderColor: 'rgba(0,212,255,0.4)', backgroundColor: 'rgba(0,212,255,0.08)' },
  filterText: { fontSize: 12, color: 'rgba(232,240,254,0.4)', fontWeight: '600' },
  filterTextActive: { color: '#00d4ff' },
  clearBtn: { marginLeft: 'auto', padding: 8 },
  clearText: { fontSize: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)' },
  itemIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#e8f0fe' },
  itemDesc: { fontSize: 12, color: 'rgba(232,240,254,0.4)', marginTop: 2 },
  itemTime: { fontSize: 10, color: 'rgba(232,240,254,0.3)', fontFamily: 'monospace' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 42, marginBottom: 14 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#e8f0fe', marginBottom: 6 },
  emptyDesc: { fontSize: 12, color: 'rgba(232,240,254,0.35)', textAlign: 'center', paddingHorizontal: 50 },
});
