import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Modal, Linking, ActivityIndicator, Platform,
} from 'react-native';
import { collection, getDocs, addDoc, deleteDoc, doc, setDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const RELATIONS = ['Son/Daughter', 'Spouse', 'Doctor', 'Caregiver', 'Neighbor', 'Other'];

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', relation: 'Son/Daughter', email: '', primary: false });

  const user = auth.currentUser;
  const contactsRef = collection(db, 'users', user.uid, 'contacts');

  useEffect(() => { loadContacts(); }, []);

  const loadContacts = async () => {
    try {
      const snap = await getDocs(query(contactsRef, orderBy('createdAt', 'desc')));
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      setContacts(list);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const openAdd = () => {
    setEditId(null);
    setForm({ name: '', phone: '', relation: 'Son/Daughter', email: '', primary: false });
    setModalVisible(true);
  };

  const openEdit = (c) => {
    setEditId(c.id);
    setForm({ name: c.name, phone: c.phone, relation: c.relation || 'Other', email: c.email || '', primary: !!c.primary });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      Alert.alert('Error', 'Name and phone are required.');
      return;
    }
    setSaving(true);
    try {
      const data = { ...form, updatedAt: serverTimestamp() };
      if (editId) {
        await setDoc(doc(db, 'users', user.uid, 'contacts', editId), data, { merge: true });
      } else {
        data.createdAt = serverTimestamp();
        await addDoc(contactsRef, data);
      }
      setModalVisible(false);
      await loadContacts();
    } catch (e) {
      Alert.alert('Error', 'Failed to save contact.');
    }
    setSaving(false);
  };

  const handleDelete = (c) => {
    Alert.alert('Delete Contact', `Remove ${c.name} from emergency contacts?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteDoc(doc(db, 'users', user.uid, 'contacts', c.id));
        await loadContacts();
      }},
    ]);
  };

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color="#00d4ff" /></View>;
  }

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={s.scroll}>
        {contacts.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📞</Text>
            <Text style={s.emptyTitle}>No Emergency Contacts</Text>
            <Text style={s.emptyDesc}>Add contacts who should be notified during critical health events.</Text>
          </View>
        ) : (
          contacts.map(c => (
            <View key={c.id} style={s.card}>
              <View style={s.cardRow}>
                <Text style={s.avatar}>{c.relation === 'Doctor' ? '👨‍⚕️' : '👤'}</Text>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={s.name}>{c.name}</Text>
                    {c.primary && <View style={s.primaryBadge}><Text style={s.primaryText}>PRIMARY</Text></View>}
                  </View>
                  <Text style={s.phone}>{c.phone}</Text>
                  <Text style={s.relation}>{c.relation}</Text>
                </View>
              </View>
              <View style={s.actions}>
                <TouchableOpacity style={s.actionBtn} onPress={() => Linking.openURL(`tel:${c.phone}`)}>
                  <Text style={s.actionText}>📞 Call</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.actionBtn} onPress={() => Linking.openURL(`sms:${c.phone}`)}>
                  <Text style={s.actionText}>💬 SMS</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.actionBtn} onPress={() => openEdit(c)}>
                  <Text style={s.actionText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.actionBtn, s.deleteBtn]} onPress={() => handleDelete(c)}>
                  <Text style={[s.actionText, { color: '#ff1744' }]}>🗑</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={openAdd}>
        <Text style={s.fabText}>＋</Text>
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>{editId ? 'Edit Contact' : 'Add Contact'}</Text>

            <Text style={s.label}>NAME</Text>
            <TextInput style={s.input} value={form.name} onChangeText={v => setForm(f=>({...f, name:v}))} placeholder="Dr. Priya Sharma" placeholderTextColor="#555" />

            <Text style={s.label}>PHONE</Text>
            <TextInput style={s.input} value={form.phone} onChangeText={v => setForm(f=>({...f, phone:v}))} placeholder="+91 98765 43210" placeholderTextColor="#555" keyboardType="phone-pad" />

            <Text style={s.label}>RELATIONSHIP</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {RELATIONS.map(r => (
                <TouchableOpacity key={r} style={[s.chip, form.relation === r && s.chipActive]} onPress={() => setForm(f=>({...f, relation:r}))}>
                  <Text style={[s.chipText, form.relation === r && s.chipTextActive]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={s.label}>EMAIL (OPTIONAL)</Text>
            <TextInput style={s.input} value={form.email} onChangeText={v => setForm(f=>({...f, email:v}))} placeholder="email@example.com" placeholderTextColor="#555" keyboardType="email-address" />

            <TouchableOpacity style={s.checkRow} onPress={() => setForm(f=>({...f, primary:!f.primary}))}>
              <View style={[s.checkbox, form.primary && s.checkboxOn]} />
              <Text style={s.checkLabel}>Set as Primary Contact</Text>
            </TouchableOpacity>

            <View style={s.modalActions}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#000" /> : <Text style={s.saveText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060b18' },
  scroll: { padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#060b18' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#e8f0fe', marginBottom: 8 },
  emptyDesc: { fontSize: 13, color: 'rgba(232,240,254,0.4)', textAlign: 'center', paddingHorizontal: 40 },
  card: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 18, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardRow: { flexDirection: 'row', gap: 14, marginBottom: 14 },
  avatar: { fontSize: 28, marginTop: 4 },
  name: { fontSize: 16, fontWeight: '700', color: '#e8f0fe' },
  phone: { fontSize: 14, color: '#00d4ff', marginTop: 2, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  relation: { fontSize: 11, color: 'rgba(232,240,254,0.4)', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 2 },
  primaryBadge: { backgroundColor: 'rgba(0,230,118,0.15)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: 'rgba(0,230,118,0.3)' },
  primaryText: { fontSize: 9, fontWeight: '700', color: '#00e676', letterSpacing: 0.5 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  deleteBtn: { borderColor: 'rgba(255,23,68,0.3)' },
  actionText: { fontSize: 12, color: '#e8f0fe', fontWeight: '600' },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: '#00d4ff', alignItems: 'center', justifyContent: 'center', shadowColor: '#00d4ff', shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  fabText: { fontSize: 28, color: '#000', fontWeight: '700', marginTop: -2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(6,11,24,0.9)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: '#0f1b30', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: 'rgba(0,212,255,0.2)' },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#e8f0fe', marginBottom: 20 },
  label: { fontSize: 10, fontWeight: '700', color: 'rgba(232,240,254,0.5)', letterSpacing: 1, marginBottom: 6 },
  input: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: 14, color: '#e8f0fe', fontSize: 15, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginRight: 8 },
  chipActive: { borderColor: 'rgba(0,212,255,0.4)', backgroundColor: 'rgba(0,212,255,0.1)' },
  chipText: { fontSize: 12, color: 'rgba(232,240,254,0.5)' },
  chipTextActive: { color: '#00d4ff' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20, marginTop: 4 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  checkboxOn: { backgroundColor: '#00d4ff', borderColor: '#00d4ff' },
  checkLabel: { fontSize: 13, color: 'rgba(232,240,254,0.6)' },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center' },
  cancelText: { color: 'rgba(232,240,254,0.5)', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 50, backgroundColor: '#00d4ff', alignItems: 'center' },
  saveText: { color: '#000', fontWeight: '700' },
});
