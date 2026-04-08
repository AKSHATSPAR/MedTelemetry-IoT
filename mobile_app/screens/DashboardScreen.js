import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Linking, Alert, Vibration, Modal, Animated, Platform,
} from 'react-native';
import { Audio } from 'expo-av';
import { signOut } from 'firebase/auth';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, THINGSPEAK, THRESHOLDS } from '../services/firebase';

// ═══════════════════════════════════════
//  ALARM SOUND GENERATOR
//  Creates a WAV file in memory for alarm
// ═══════════════════════════════════════
function generateAlarmWav() {
  const sampleRate = 8000;
  const duration = 2; // seconds
  const numSamples = sampleRate * duration;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // WAV header
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Generate alternating high/low frequency alarm tone
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const freq = (Math.floor(t * 4) % 2 === 0) ? 880 : 660; // alternating tones
    const sample = Math.sin(2 * Math.PI * freq * t) * 0.8;
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  // Convert to base64
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  // Use a simpler approach - return the buffer for expo-av
  return buffer;
}

export default function DashboardScreen({ navigation }) {
  const [data, setData] = useState({ temp: 0, hum: 0, fall: 0, bpm: 0, time: null, entry: null });
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState('stable');
  const [primaryContact, setPrimaryContact] = useState(null);
  const [fallModalVisible, setFallModalVisible] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const pollRef = useRef(null);
  const prevFallRef = useRef(0);
  const countdownRef = useRef(null);
  const soundRef = useRef(null);
  const contactRef = useRef(null);  // ← Always holds latest contact (avoids stale closure)
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Setup header buttons
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', marginRight: 4 }}>
          <TouchableOpacity onPress={() => navigation.navigate('Contacts')} style={s.navBtn}>
            <Text style={s.navBtnText}>📞</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('History')} style={s.navBtn}>
            <Text style={s.navBtnText}>📋</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={s.navBtn}>
            <Text style={[s.navBtnText, { fontSize: 11 }]}>Logout</Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation]);

  // Load primary contact
  useEffect(() => { loadPrimaryContact(); }, []);

  const loadPrimaryContact = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const snap = await getDocs(collection(db, 'users', user.uid, 'contacts'));
      let primary = null;
      snap.forEach(d => {
        const c = d.data();
        if (c.primary) primary = c;
        if (!primary) primary = c;
      });
      setPrimaryContact(primary);
      contactRef.current = primary;  // ← Keep ref in sync
    } catch (e) { console.log('No contacts yet'); }
  };

  // ═══════════════════════════════════════
  //  ALARM SYSTEM
  // ═══════════════════════════════════════
  const playAlarmSound = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true, // Important: plays even in silent mode!
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });

      // Use a beep sound approach - play system notification repeatedly
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg' },
        { shouldPlay: true, isLooping: true, volume: 1.0 }
      );
      soundRef.current = sound;
    } catch (e) {
      console.log('Alarm sound fallback - using vibration only:', e);
    }
  };

  const stopAlarm = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    } catch (e) { console.log('Stop alarm err:', e); }
    Vibration.cancel();
  };

  const startFallAlarm = () => {
    // 1. Show full-screen modal
    setFallModalVisible(true);
    setCountdown(30);

    // 2. Play alarm sound
    playAlarmSound();

    // 3. Vibrate pattern (repeating)
    Vibration.vibrate([0, 800, 400, 800, 400, 800], true);

    // 4. Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 400, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ])
    ).start();

    // 5. Start 30-second countdown → auto-call
    countdownRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          // Time's up — auto-call emergency contact
          clearInterval(countdownRef.current);
          autoCallEmergency();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // 6. Log to Firestore
    try {
      const user = auth.currentUser;
      if (user) {
        addDoc(collection(db, 'users', user.uid, 'alerts'), {
          type: 'fall', timestamp: serverTimestamp(),
          bpm: data.bpm, temp: data.temp,
        });
      }
    } catch (e) {}
  };

  const dismissFallAlarm = () => {
    setFallModalVisible(false);
    stopAlarm();
    if (countdownRef.current) clearInterval(countdownRef.current);
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  const autoCallEmergency = () => {
    setFallModalVisible(false);
    stopAlarm();
    if (countdownRef.current) clearInterval(countdownRef.current);

    const contact = contactRef.current;  // ← Read from ref, NOT state
    if (contact?.phone) {
      // Make the call
      console.log('[FALL] Auto-calling:', contact.name, contact.phone);
      Linking.openURL(`tel:${contact.phone}`);
    } else {
      Alert.alert(
        '⚠ No Emergency Contact',
        'Fall detected but no emergency contact is set up. Please add one immediately.',
        [{ text: 'Add Now', onPress: () => navigation.navigate('Contacts') }]
      );
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAlarm();
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // ═══════════════════════════════════════
  //  THINGSPEAK POLLING
  // ═══════════════════════════════════════
  useEffect(() => {
    fetchData();
    pollRef.current = setInterval(fetchData, THINGSPEAK.pollMs);
    return () => clearInterval(pollRef.current);
  }, []);

  const fetchData = async () => {
    try {
      const r = await fetch(`https://api.thingspeak.com/channels/${THINGSPEAK.channelId}/feeds/last.json?api_key=${THINGSPEAK.readApiKey}`);
      const d = await r.json();
      const bpm = parseInt(d.field4) || 0;
      const temp = parseFloat(d.field1) || 0;
      const hum = parseFloat(d.field2) || 0;
      const fall = parseInt(d.field3) || 0;

      setData({ temp, hum, fall, bpm, time: d.created_at, entry: d.entry_id });

      // FALL DETECTION — trigger alarm
      if (fall === 1 && prevFallRef.current !== 1) {
        startFallAlarm();
      } else if (fall === 0 && prevFallRef.current === 1) {
        // Fall cleared by firmware
        dismissFallAlarm();
      }
      prevFallRef.current = fall;

      // Status evaluation
      if (fall === 1) {
        setStatus('critical');
      } else if (bpm > 0 && (bpm < THRESHOLDS.bpmLow || bpm > THRESHOLDS.bpmHigh)) {
        setStatus('attention');
      } else if (temp < THRESHOLDS.tempLow || temp >= THRESHOLDS.tempHigh) {
        setStatus('attention');
      } else {
        setStatus('stable');
      }
    } catch (e) { console.error('[Fetch]', e); }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    await loadPrimaryContact();
    setRefreshing(false);
  };

  const callEmergency = () => {
    const contact = contactRef.current;  // ← Read from ref
    if (contact?.phone) {
      Linking.openURL(`tel:${contact.phone}`);
    } else {
      Alert.alert('No Contact', 'Add an emergency contact first.', [
        { text: 'Add Now', onPress: () => navigation.navigate('Contacts') },
      ]);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => signOut(auth) },
    ]);
  };

  // ═══════════════════════════════════════
  //  VITALS EVALUATION
  // ═══════════════════════════════════════
  const evalHR = (bpm) => {
    if (!bpm) return { label: 'No finger detected', color: '#555' };
    if (bpm < THRESHOLDS.bpmLow) return { label: '⚠ Bradycardia', color: '#ffd740' };
    if (bpm > THRESHOLDS.bpmHigh) return { label: '🚨 Tachycardia', color: '#ff1744' };
    return { label: 'Normal', color: '#00e676' };
  };

  const evalTemp = (t) => {
    if (t < THRESHOLDS.tempLow) return { label: '⚠ Hypothermia risk', color: '#ffd740' };
    if (t >= THRESHOLDS.tempHigh) return { label: '⚠ Heatstroke risk', color: '#ff9800' };
    return { label: 'Normal range', color: '#00e676' };
  };

  const hr = evalHR(data.bpm);
  const tmp = evalTemp(data.temp);
  const timeSince = data.time ? Math.floor((Date.now() - new Date(data.time).getTime()) / 60000) : null;
  const isOnline = timeSince !== null && timeSince < THRESHOLDS.offlineMins;

  return (
    <View style={s.container}>
      <ScrollView
        style={s.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00d4ff" />}
      >
        {/* Status Banner */}
        {status === 'critical' && (
          <View style={[s.banner, { backgroundColor: 'rgba(255,23,68,0.2)', borderColor: '#ff1744' }]}>
            <Text style={[s.bannerText, { color: '#ff1744' }]}>🚨 FALL DETECTED — Check patient immediately</Text>
          </View>
        )}
        {status === 'attention' && (
          <View style={[s.banner, { backgroundColor: 'rgba(255,152,0,0.15)', borderColor: '#ff9800' }]}>
            <Text style={[s.bannerText, { color: '#ff9800' }]}>⚠ Vital threshold exceeded</Text>
          </View>
        )}

        {/* Status + Connection Row */}
        <View style={s.statusRow}>
          <View style={[s.statusPill, status === 'stable' && s.pillStable, status === 'attention' && s.pillWarn, status === 'critical' && s.pillCrit]}>
            <View style={[s.statusDot, { backgroundColor: status === 'stable' ? '#00e676' : status === 'critical' ? '#ff1744' : '#ffd740' }]} />
            <Text style={[s.statusText, { color: status === 'stable' ? '#00e676' : status === 'critical' ? '#ff1744' : '#ffd740' }]}>
              {status === 'stable' ? 'PATIENT STABLE' : status === 'critical' ? 'FALL DETECTED' : 'ATTENTION'}
            </Text>
          </View>
          <View style={[s.connBadge, isOnline ? s.connOnline : s.connOffline]}>
            <View style={[s.connDot, { backgroundColor: isOnline ? '#00e676' : '#ff1744' }]} />
            <Text style={{ color: isOnline ? '#00e676' : '#ff1744', fontSize: 11, fontWeight: '700' }}>
              {isOnline ? 'LIVE' : 'OFFLINE'}
            </Text>
          </View>
        </View>

        {/* Vital Cards */}
        <Text style={s.section}>LIVE VITALS</Text>

        <View style={s.grid}>
          {/* Heart Rate */}
          <View style={[s.vitalCard, hr.color === '#ffd740' && s.cardWarn, hr.color === '#ff1744' && s.cardCrit]}>
            <View style={s.cardTop}><Text style={s.cardLabel}>Heart Rate</Text><Text style={s.cardIcon}>💓</Text></View>
            <Text style={[s.cardValue, { color: hr.color }]}>{data.bpm || '---'}</Text>
            <Text style={s.cardUnit}>BPM</Text>
            <View style={[s.statusBar, { backgroundColor: hr.color }]} />
            <Text style={[s.cardStatus, { color: hr.color }]}>{hr.label}</Text>
          </View>

          {/* Temperature */}
          <View style={[s.vitalCard, tmp.color === '#ffd740' && s.cardWarn]}>
            <View style={s.cardTop}><Text style={s.cardLabel}>Temperature</Text><Text style={s.cardIcon}>🌡️</Text></View>
            <Text style={[s.cardValue, { color: tmp.color }]}>{data.temp.toFixed(1)}°</Text>
            <Text style={s.cardUnit}>Celsius</Text>
            <View style={[s.statusBar, { backgroundColor: tmp.color }]} />
            <Text style={[s.cardStatus, { color: tmp.color }]}>{tmp.label}</Text>
          </View>

          {/* Humidity */}
          <View style={s.vitalCard}>
            <View style={s.cardTop}><Text style={s.cardLabel}>Humidity</Text><Text style={s.cardIcon}>💧</Text></View>
            <Text style={[s.cardValue, { color: data.hum > THRESHOLDS.humHigh ? '#ffd740' : '#00d4ff' }]}>{Math.round(data.hum)}%</Text>
            <Text style={s.cardUnit}>Relative</Text>
            <View style={[s.statusBar, { backgroundColor: data.hum > THRESHOLDS.humHigh ? '#ffd740' : '#00d4ff' }]} />
            <Text style={[s.cardStatus, { color: data.hum > THRESHOLDS.humHigh ? '#ffd740' : '#00e676' }]}>
              {data.hum > THRESHOLDS.humHigh ? '⚠ High humidity' : 'Comfort range'}
            </Text>
          </View>

          {/* Fall Detection */}
          <View style={[s.vitalCard, data.fall === 1 && s.cardCrit]}>
            <View style={s.cardTop}><Text style={s.cardLabel}>Fall Detection</Text><Text style={s.cardIcon}>🛡️</Text></View>
            <Text style={[s.cardValue, { color: data.fall === 1 ? '#ff1744' : '#00e676', fontSize: 22 }]}>
              {data.fall === 1 ? '🚨 FALL' : '✅ SAFE'}
            </Text>
            <Text style={s.cardUnit}>Two-Phase FSM</Text>
            <View style={[s.statusBar, { backgroundColor: data.fall === 1 ? '#ff1744' : '#00e676' }]} />
          </View>
        </View>

        {/* Emergency Call Button */}
        <TouchableOpacity style={s.emergencyBtn} onPress={callEmergency} activeOpacity={0.8}>
          <Text style={s.emergencyIcon}>📞</Text>
          <View>
            <Text style={s.emergencyText}>Emergency Call</Text>
            <Text style={s.emergencySub}>{primaryContact ? `Call ${primaryContact.name}` : 'Tap to add contact'}</Text>
          </View>
        </TouchableOpacity>

        {/* Sync info */}
        <View style={s.syncBar}>
          <Text style={s.syncText}>📡 CH {THINGSPEAK.channelId}</Text>
          <Text style={s.syncText}>🔄 {timeSince !== null ? (timeSince < 1 ? 'Just now' : `${timeSince}m ago`) : '—'}</Text>
          <Text style={s.syncText}>#{data.entry || '—'}</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ═══════════════════════════════════════
           FALL ALARM FULL-SCREEN MODAL
           30-second countdown → auto-calls
         ═══════════════════════════════════════ */}
      <Modal visible={fallModalVisible} animationType="fade" transparent={false}>
        <View style={s.alarmContainer}>
          {/* Pulsing warning icon */}
          <Animated.View style={[s.alarmIconWrap, { transform: [{ scale: pulseAnim }] }]}>
            <Text style={s.alarmIcon}>🚨</Text>
          </Animated.View>

          <Text style={s.alarmTitle}>FALL DETECTED</Text>
          <Text style={s.alarmSubtitle}>Patient may need immediate assistance</Text>

          {/* Countdown ring */}
          <View style={s.countdownWrap}>
            <Text style={s.countdownNumber}>{countdown}</Text>
            <Text style={s.countdownLabel}>seconds until auto-call</Text>
          </View>

          <Text style={s.alarmContact}>
            {primaryContact
              ? `📞 Calling ${primaryContact.name} in ${countdown}s`
              : '⚠ No emergency contact set'}
          </Text>

          {/* Action buttons */}
          <View style={s.alarmActions}>
            <TouchableOpacity style={s.callNowBtn} onPress={autoCallEmergency}>
              <Text style={s.callNowText}>📞 CALL NOW</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.dismissBtn} onPress={dismissFallAlarm}>
              <Text style={s.dismissText}>✕ I'M OKAY — Dismiss</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.alarmFooter}>
            This alarm was triggered by the fall detection sensor.{'\n'}
            If this is a false alarm, press "I'm Okay" to cancel.
          </Text>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060b18' },
  banner: { padding: 12, borderBottomWidth: 2, alignItems: 'center' },
  bannerText: { fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  statusPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50, borderWidth: 1.5 },
  pillStable: { borderColor: 'rgba(0,230,118,0.4)', backgroundColor: 'rgba(0,230,118,0.08)' },
  pillWarn: { borderColor: 'rgba(255,215,64,0.4)', backgroundColor: 'rgba(255,215,64,0.08)' },
  pillCrit: { borderColor: 'rgba(255,23,68,0.5)', backgroundColor: 'rgba(255,23,68,0.1)' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  connBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  connOnline: { borderColor: 'rgba(0,230,118,0.3)', backgroundColor: 'rgba(0,230,118,0.07)' },
  connOffline: { borderColor: 'rgba(255,23,68,0.3)', backgroundColor: 'rgba(255,23,68,0.07)' },
  connDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  section: { fontSize: 11, fontWeight: '700', color: 'rgba(232,240,254,0.3)', letterSpacing: 1.5, marginLeft: 16, marginTop: 8, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, justifyContent: 'space-between' },
  vitalCard: {
    width: '48%', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 18, padding: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 12, overflow: 'hidden',
  },
  cardWarn: { borderColor: 'rgba(255,215,64,0.4)' },
  cardCrit: { borderColor: 'rgba(255,23,68,0.5)' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(232,240,254,0.5)', letterSpacing: 1, textTransform: 'uppercase' },
  cardIcon: { fontSize: 18 },
  cardValue: { fontSize: 36, fontWeight: '700', letterSpacing: -2, marginBottom: 2 },
  cardUnit: { fontSize: 11, color: 'rgba(232,240,254,0.3)', marginBottom: 12 },
  statusBar: { height: 3, borderRadius: 2, marginBottom: 8 },
  cardStatus: { fontSize: 11, fontWeight: '600' },
  emergencyBtn: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginTop: 20, padding: 18,
    backgroundColor: 'rgba(255,23,68,0.12)', borderRadius: 18,
    borderWidth: 1.5, borderColor: 'rgba(255,23,68,0.4)',
  },
  emergencyIcon: { fontSize: 32, marginRight: 14 },
  emergencyText: { fontSize: 17, fontWeight: '800', color: '#ff1744' },
  emergencySub: { fontSize: 12, color: 'rgba(232,240,254,0.5)', marginTop: 2 },
  syncBar: {
    flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: 16, marginTop: 16,
    padding: 12, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  syncText: { fontSize: 11, color: 'rgba(232,240,254,0.35)' },
  navBtn: { paddingHorizontal: 10, paddingVertical: 4 },
  navBtnText: { fontSize: 16, color: '#e8f0fe' },

  // ═══ FALL ALARM MODAL ═══
  alarmContainer: {
    flex: 1, backgroundColor: '#1a0000', alignItems: 'center', justifyContent: 'center', padding: 32,
  },
  alarmIconWrap: {
    width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,23,68,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
    borderWidth: 3, borderColor: 'rgba(255,23,68,0.5)',
  },
  alarmIcon: { fontSize: 52 },
  alarmTitle: { fontSize: 32, fontWeight: '900', color: '#ff1744', letterSpacing: 2, marginBottom: 8 },
  alarmSubtitle: { fontSize: 15, color: 'rgba(255,255,255,0.6)', marginBottom: 32, textAlign: 'center' },
  countdownWrap: { alignItems: 'center', marginBottom: 24 },
  countdownNumber: {
    fontSize: 72, fontWeight: '900', color: '#ff1744',
    textShadowColor: 'rgba(255,23,68,0.5)', textShadowRadius: 20,
  },
  countdownLabel: { fontSize: 13, color: 'rgba(255,255,255,0.4)', letterSpacing: 0.5, marginTop: -4 },
  alarmContact: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 32, textAlign: 'center' },
  alarmActions: { width: '100%', marginBottom: 24 },
  callNowBtn: {
    backgroundColor: '#ff1744', borderRadius: 50, paddingVertical: 18,
    alignItems: 'center', marginBottom: 12,
  },
  callNowText: { fontSize: 18, fontWeight: '900', color: '#fff', letterSpacing: 1 },
  dismissBtn: {
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 50,
    paddingVertical: 16, alignItems: 'center',
  },
  dismissText: { fontSize: 15, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  alarmFooter: { fontSize: 11, color: 'rgba(255,255,255,0.3)', textAlign: 'center', lineHeight: 18 },
});
