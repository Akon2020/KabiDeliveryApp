import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Accès aux fonctions de l'appareil. Chaque fonction tolère l'absence du module natif :
 * l'application reste utilisable sans permission.
 */

const isWeb = Platform.OS === 'web';

type NotificationsModule = typeof import('expo-notifications');

function notificationsModule(): NotificationsModule | null {
  if (isWeb) return null;
  try {
    // Chargement différé : le module n'existe pas dans Expo Go sur Android.
    const module = require('expo-notifications') as NotificationsModule;
    // Sans ce réglage, rien ne s'affiche quand l'application est ouverte.
    module.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    return module;
  } catch {
    return null;
  }
}

export async function requestNotifications(): Promise<boolean> {
  try {
    const result = await notificationsModule()?.requestPermissionsAsync();
    return result?.granted ?? false;
  } catch {
    return false;
  }
}

export async function notifyDevice(title: string, body: string): Promise<void> {
  try {
    await notificationsModule()?.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
  } catch {
    // Notification locale indisponible : le message reste visible dans l'application.
  }
}

export async function requestLocation(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return null;
    const last = await Location.getLastKnownPositionAsync();
    const position =
      last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return null;
  }
}

/** Photo prise avec l'appareil, ou choisie dans la galerie si la caméra est indisponible. */
export async function takePhoto(): Promise<{ uri: string; name: string } | null> {
  try {
    const options: ImagePicker.ImagePickerOptions = { quality: 0.5, mediaTypes: ['images'] };
    const camera = isWeb ? null : await ImagePicker.requestCameraPermissionsAsync();
    const result = camera?.granted
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    const asset = result.canceled ? null : result.assets[0];
    return asset ? { uri: asset.uri, name: asset.fileName ?? 'photo.jpg' } : null;
  } catch {
    return null;
  }
}

export async function biometricsAvailable(): Promise<boolean> {
  if (isWeb) return false;
  try {
    return (
      (await LocalAuthentication.hasHardwareAsync()) &&
      (await LocalAuthentication.isEnrolledAsync())
    );
  } catch {
    return false;
  }
}

export async function authenticate(promptMessage: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Annuler',
      disableDeviceFallback: true,
    });
    return result.success;
  } catch {
    return false;
  }
}

const PIN_KEY = 'kabi_app_pin';

export async function readPin(): Promise<string | null> {
  if (isWeb) return null;
  return SecureStore.getItemAsync(PIN_KEY).catch(() => null);
}

export async function savePin(pin: string | null): Promise<void> {
  if (isWeb) return;
  if (pin) await SecureStore.setItemAsync(PIN_KEY, pin);
  else await SecureStore.deleteItemAsync(PIN_KEY);
}
