import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';

export default function ResetPassword() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('Checking your recovery link…');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (!code) {
      setMessage('Request a new reset email and open it on this device.');
      return;
    }
    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (!active) return;
      setReady(!error);
      setMessage(error ? 'This link has expired. Request a new reset email.' : 'Choose a password with at least six characters.');
    }).catch(() => { if (active) setMessage('Could not verify this link. Check your connection.'); });
    return () => { active = false; };
  }, [code]);

  async function save() {
    setBusy(true);
    try {
      const {error} = await supabase.auth.updateUser({ password });
      if (error) setMessage(error.message);
      else router.replace('/(tabs)');
    } catch {
      setMessage('Could not update your password. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <View style={{padding: 24, gap: 16}}>
    <Text accessibilityRole="header" style={{fontSize: 26, fontWeight: '700'}}>Choose a new password</Text>
    <Text accessibilityLiveRegion="polite">{message}</Text>
    {ready && <>
      <Input label="New password" value={password} secureTextEntry onChangeText={setPassword} />
      <Button title="Update password" onPress={save} disabled={password.length < 6} loading={busy} />
    </>}
    {!ready && <Button title="Request another email" onPress={() => router.replace('/(auth)/forgot-password')} />}
  </View>;
}
