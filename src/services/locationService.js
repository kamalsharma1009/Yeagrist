import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

/**
 * Requests foreground location permission and returns current GPS coordinates.
 */
export async function getCurrentCoordinates() {
  const { status } = await Location.requestForegroundPermissionsAsync();

  if (status !== 'granted') {
    throw new Error(
      'Location permission was denied. Please allow location access in settings to tag the street light pole.'
    );
  }

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new Error(
      'Device GPS / Location services are turned off. Please enable GPS and try again.'
    );
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: Number(position.coords.latitude.toFixed(6)),
    longitude: Number(position.coords.longitude.toFixed(6)),
  };
}

/**
 * Opens the given latitude & longitude in Google Maps or default map application.
 */
export async function openCoordinatesInMaps(latitude, longitude, label = 'Street Light Location') {
  if (latitude == null || longitude == null) {
    throw new Error('GPS coordinates are not available for this complaint.');
  }

  const encodedLabel = encodeURIComponent(label);
  const url = Platform.select({
    android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodedLabel})`,
    ios: `maps:0,0?q=${encodedLabel}@${latitude},${longitude}`,
    default: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
  });

  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return;
  }

  await Linking.openURL(
    `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
  );
}
