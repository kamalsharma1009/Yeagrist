import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { openCoordinatesInMaps } from '../../services/locationService';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
          <MaterialCommunityIcons
            name="map-marker-radius"
            size={18}
            color={COLORS.secondary}
          />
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
          <Text style={styles.openText}>Open in Google Maps</Text>
          <MaterialCommunityIcons
            name="open-in-new"
            size={15}
            color={COLORS.secondary}
          />
        </TouchableOpacity>
      </View>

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
    backgroundColor: COLORS.secondaryLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  coordInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  coordText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: 5,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '700',
  },
  map: {
    width: '100%',
    height: 170,
  },
});
