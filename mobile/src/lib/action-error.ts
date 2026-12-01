import { Alert } from 'react-native';

export function showActionError(error: unknown) {
  const detail = error && typeof error === 'object' && 'message' in error
    ? String(error.message) : 'Check your connection and try again.';
  Alert.alert('Could not complete the action', detail);
}
