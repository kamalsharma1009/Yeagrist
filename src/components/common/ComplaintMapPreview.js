import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MapPin, ExternalLink } from 'lucide-react-native';
import { openCoordinatesInMaps } from '../../services/locationService';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

const HAS_MAPS_API_KEY = Boolean(
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY &&
    !process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY.includes('your_google_maps')
);

export default function ComplaintMapPreview({
  latitude,
  longitude,
  poleId,
  title,
}) {
  if (latitude == null || longitude == null) {
    return null;
  }

  const region = {
    latitude: Number(latitude),
    longitude: Number(longitude),
    latitudeDelta: 0.004,
    longitudeDelta: 0.004,
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.coordInfo}>
          <MapPin size={16} color={COLORS.secondary} />
          <Text style={styles.coordText}>
            GPS: {latitude}, {longitude}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() =>
            openCoordinatesInMaps(
              latitude,
              longitude,
              title || `Pole ${poleId || ''}`
            ).catch(() => {})
          }
          style={styles.openBtn}
        >
          <Text style={styles.openText}>Open Maps</Text>
          <ExternalLink size={14} color={COLORS.deepForest} />
        </TouchableOpacity>
      </View>

      {HAS_MAPS_API_KEY ? (
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={region}
          scrollEnabled={false}
          zoomEnabled={false}
        >
          <Marker
            coordinate={{
              latitude: Number(latitude),
              longitude: Number(longitude),
            }}
            title={poleId ? `Pole ${poleId}` : 'Street Light Pole'}
            description={title || 'Complaint Location'}
          />
        </MapView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
  },
  coordInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  coordText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  openText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  map: {
    width: '100%',
    height: 170,
  },
});
