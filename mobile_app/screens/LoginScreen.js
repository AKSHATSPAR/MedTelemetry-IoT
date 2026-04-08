import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../services/firebase';

export default function LoginScreen() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const friendlyError = (code) => {
    const map = {
      'auth/user-not-found': 'No account found with this email.',
      'auth/wrong-password': 'Incorrect password.',
      'auth/invalid-credential': 'Invalid email or password.',
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password must be at least 6 characters.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/too-many-requests': 'Too many attempts. Wait a moment.',
    };
    return map[code] || 'An error occurred. Please try again.';
  };

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter email and password.');
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      Alert.alert('Authentication Error', friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={s.header}>
          <View style={s.logoIcon}><Text style={s.logoEmoji}>❤️</Text></View>
          <Text style={s.title}>MedTelemetry</Text>
          <Text style={s.subtitle}>Smart Patient Monitoring</Text>
        </View>

        {/* Card */}
        <View style={s.card}>
          {/* Tabs */}
          <View style={s.tabRow}>
            <TouchableOpacity style={[s.tab, !isSignUp && s.tabActive]} onPress={() => setIsSignUp(false)}>
              <Text style={[s.tabText, !isSignUp && s.tabTextActive]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.tab, isSignUp && s.tabActive]} onPress={() => setIsSignUp(true)}>
              <Text style={[s.tabText, isSignUp && s.tabTextActive]}>Sign Up</Text>
            </TouchableOpacity>
          </View>

          {isSignUp && (
            <View style={s.inputGroup}>
              <Text style={s.label}>FULL NAME</Text>
              <TextInput style={s.input} placeholder="Dr. Jane Smith" placeholderTextColor="#555"
                value={name} onChangeText={setName} autoCapitalize="words" />
            </View>
          )}

          <View style={s.inputGroup}>
            <Text style={s.label}>EMAIL ADDRESS</Text>
            <TextInput style={s.input} placeholder="doctor@hospital.com" placeholderTextColor="#555"
              value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          </View>

          <View style={s.inputGroup}>
            <Text style={s.label}>PASSWORD</Text>
            <TextInput style={s.input} placeholder="••••••••" placeholderTextColor="#555"
              value={password} onChangeText={setPassword} secureTextEntry />
          </View>

          <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleAuth} disabled={loading}>
            {loading ? <ActivityIndicator color="#000" /> : (
              <Text style={s.btnText}>{isSignUp ? 'Create Account' : 'Sign In'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)} style={s.switchRow}>
            <Text style={s.switchText}>
              {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
              <Text style={s.switchLink}>{isSignUp ? 'Sign In' : 'Create one'}</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Trust badges */}
        <View style={s.badges}>
          <Text style={s.badge}>🔒 Encrypted</Text>
          <Text style={s.badge}>📡 Real-time</Text>
          <Text style={s.badge}>🏥 Clinical</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060b18' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  logoIcon: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#1a237e', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoEmoji: { fontSize: 28 },
  title: { fontSize: 28, fontWeight: '800', color: '#e8f0fe', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: 'rgba(232,240,254,0.5)', marginTop: 4 },
  card: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 18, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  tabRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 4, marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabActive: { backgroundColor: 'rgba(0,212,255,0.15)' },
  tabText: { fontSize: 14, fontWeight: '600', color: 'rgba(232,240,254,0.35)' },
  tabTextActive: { color: '#00d4ff' },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 11, fontWeight: '700', color: 'rgba(232,240,254,0.5)', letterSpacing: 1, marginBottom: 8 },
  input: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: 14, color: '#e8f0fe', fontSize: 15 },
  btn: { backgroundColor: '#00d4ff', borderRadius: 50, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontSize: 15, fontWeight: '700', color: '#000' },
  switchRow: { marginTop: 20, alignItems: 'center' },
  switchText: { color: 'rgba(232,240,254,0.5)', fontSize: 14 },
  switchLink: { color: '#00d4ff', fontWeight: '600' },
  badges: { flexDirection: 'row', justifyContent: 'center', marginTop: 28, gap: 16 },
  badge: { fontSize: 11, color: 'rgba(232,240,254,0.3)' },
});
