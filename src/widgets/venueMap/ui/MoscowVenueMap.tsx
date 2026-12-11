import { useMinimumLoading } from '@/shared/lib';
import { useEffect, useRef, useState } from 'react';
import { Map, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Block, LoadingState } from '@/shared/ui';
import { useTheme } from '@/features/themeSwitch';
import type { VenueGeoJSON, VenueMapBounds, VenuePoint } from '@/entities/venue';
import styles from './moscowVenueMap.module.scss';
import { MapCanvas } from './MapCanvas';
import { texts } from '../texts';

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

const venueSource = 'venues';

const emptyFeatureCollection: VenueGeoJSON = { type: 'FeatureCollection', features: [] };

export function MoscowVenueMap({
  data,
  nearbyPoint,
  nearbyRadiusMeters,
  locationLabel,
  onManualLocation,
  onVenue,
  onBoundsChange,
}: {
  data: VenueGeoJSON | null | undefined;
  nearbyPoint: VenuePoint | null;
  nearbyRadiusMeters: number;
  locationLabel: string;
  onManualLocation?: (point: VenuePoint) => void;
  onVenue: (id: number) => void;
  onBoundsChange: (bounds: VenueMapBounds) => void;
}) {
  const { theme } = useTheme();
  const styleUrl = `https://tiles.openfreemap.org/styles/${theme === 'dark' ? 'dark' : 'liberty'}`;
  const latestData = useRef(data);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let map: Map;

    try {
      map = new Map({
        container: container.current,
        center: [37.62, 55.75],
        zoom: 10,
        minZoom: 8,
        renderWorldCopies: false,
        cooperativeGestures: true,
        locale: {
          'CooperativeGesturesHandler.WindowsHelpText': texts.mapGestureWindows,
          'CooperativeGesturesHandler.MacHelpText': texts.mapGestureMac,
          'CooperativeGesturesHandler.MobileHelpText': texts.mapGestureMobile,
        },
        attributionControl: { compact: false },
      });
    } catch (cause) {
      console.error('Ошибка запуска карты', cause);
      setError(true);
      return;
    }

    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.on('error', ({ error: cause }) => {
      console.error('Ошибка подложки карты', cause);
      setError(true);
    });

    function publishBounds() {
      const bounds = map.getBounds();
      const [lng, lat] = map.getCenter().toArray();
      onBoundsChange({
        west: Math.max(-180, lng - 3.99, bounds.getWest()),
        south: Math.max(-90, lat - 1.99, bounds.getSouth()),
        east: Math.min(180, lng + 3.99, bounds.getEast()),
        north: Math.min(90, lat + 1.99, bounds.getNorth()),
      });
    }

    map.on('moveend', publishBounds);
    map.on('load', publishBounds);
    map.on('style.load', () => {
      map.addSource(venueSource, {
        type: 'geojson',
        data: latestData.current ?? emptyFeatureCollection,
        cluster: true,
        clusterRadius: 50,
        clusterMaxZoom: 14,
      });
      map.addLayer({
        id: 'venueClusters', type: 'circle', source: venueSource, filter: ['has', 'point_count'],
        paint: { 'circle-color': '#166b53', 'circle-radius': 19 },
      });
      map.addLayer({
        id: 'venueCount', type: 'symbol', source: venueSource, filter: ['has', 'point_count'],
        layout: { 'text-field': '{point_count_abbreviated}', 'text-size': 13 },
        paint: { 'text-color': '#ffffff' },
      });
      map.addLayer({
        id: 'venuePoint', type: 'circle', source: venueSource, filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#166b53', 'circle-radius': 7,
          'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2,
        },
      });
    });
    map.on('idle', () => {
      if (latestData.current !== undefined) setReady(true);
    });

    map.on('click', 'venuePoint', (event) => {
      const id = event.features?.[0]?.properties.venue_id;
      if (typeof id === 'number') onVenue(id);
    });

    map.on('click', 'venueClusters', (event) => {
      const feature = event.features?.[0];
      if (feature?.geometry.type !== 'Point') return;
      const [lng, lat] = feature.geometry.coordinates;
      const source = map.getSource<GeoJSONSource>(venueSource);
      if (!source) return;

      void source.getClusterExpansionZoom(feature.properties.cluster_id)
        .then((zoom) => {
          if (mapRef.current === map) map.easeTo({ center: [lng, lat], zoom });
        })
        .catch((cause) => console.error('Ошибка раскрытия группы площадок', cause));
    });

    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, [onVenue, onBoundsChange]);

  useEffect(() => {
    latestData.current = data;
    const source = mapRef.current?.getSource<GeoJSONSource>(venueSource);
    if (!source) return;
    void source.setData(data ?? emptyFeatureCollection).catch((cause) => {
      console.error('Ошибка загрузки точек карты', cause);
    });
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    setReady(false);
    setError(false);
    map.setStyle(styleUrl, { diff: false });
  }, [styleUrl, onVenue, onBoundsChange]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !nearbyPoint) return;

    const { lat, lng } = nearbyPoint;
    const element = document.createElement('span');
    element.className = styles.locationMarker;
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', locationLabel);
    element.title = locationLabel;
    const marker = new Marker({ element }).setLngLat([lng, lat]).addTo(map);
    const maxMercatorLatitude = 85.05112878;
    const latitude = Math.max(-maxMercatorLatitude, Math.min(maxMercatorLatitude, lat));
    const latitudeDelta = nearbyRadiusMeters / 111_000;
    const longitudeScale = Math.cos((Math.abs(latitude) + latitudeDelta) * Math.PI / 180);
    const longitudeDelta = latitudeDelta / longitudeScale;

    map.fitBounds(
      [[lng - longitudeDelta, Math.max(-maxMercatorLatitude, latitude - latitudeDelta)],
        [lng + longitudeDelta, Math.min(maxMercatorLatitude, latitude + latitudeDelta)]],
      { padding: 32, duration: 0 },
    );
    return () => { marker.remove(); };
  }, [nearbyPoint, nearbyRadiusMeters, locationLabel, onVenue, onBoundsChange]);

  const showLoading = useMinimumLoading(!ready && !error);
  return (
    <section className={styles.moscowVenueMap} aria-label={texts.kartaPloschadok}>
      {onManualLocation && !showLoading && !error && (
        <button type="button" className="btn ghost" onClick={() => {
          const center = mapRef.current?.getCenter().wrap();
          if (center) onManualLocation({ lat: center.lat, lng: center.lng });
        }}>{texts.useMapCenter}</button>
      )}
      {error && !showLoading && <p role="status">{texts.neUdalosZagruzitKartuPolnostyuMozhno}</p>}
      <Block className={styles.mapFrame} data-choosing-center={Boolean(onManualLocation && !showLoading && !error) || undefined}>
        <MapCanvas ref={container} data-loading={showLoading || undefined} />
        {showLoading && <LoadingState message={texts.zagruzhaemKartu} fill />}
      </Block>
    </section>
  );
}
