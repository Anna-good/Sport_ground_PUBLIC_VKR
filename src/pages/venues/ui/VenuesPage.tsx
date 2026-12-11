import { Inline, Page, Stack, LoadingState } from '@/shared/ui';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { equipmentLabels, venueRequest, type VenueGeoJSON, type VenuePageData, type VenuePoint, type VenueMapBounds } from '@/entities/venue';
import { MoscowVenueMap } from '@/widgets/venueMap';
import { routes } from '@/shared/config';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import styles from './venues.module.scss';
import { VenueFilters } from './VenueFilters';
import { VenueCatalog } from './VenueCatalog';
import { CatalogMap } from './CatalogMap';
import { texts } from '../texts';
import { locateNearby, locationErrorCode } from '../model/locateNearby';

const nearbyRadiusMeters = 3000;

type EquipmentType = { code: string; name: string };

export function VenuesPage() {
  usePageTitle(texts.ploschadki);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [point, setPoint] = useState<VenuePoint | null>(null);
  const [mapBounds, setMapBounds] = useState<VenueMapBounds>();
  const [equipmentTypes, setEquipmentTypes] = useState<EquipmentType[]>([]);
  const [equipmentError, setEquipmentError] = useState(false);
  const [message, setMessage] = useState('');
  const [manualAvailable, setManualAvailable] = useState(false);
  const [manualPoint, setManualPoint] = useState(false);
  const [locationPending, setLocationPending] = useState(false);

  const query = params.get('q') ?? '';
  const equipment = params.get('equipment') ?? '';
  const verified = params.get('verified') === '1';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const filters = new URLSearchParams();
  if (query.trim()) filters.set('q', query.trim());
  if (equipment) filters.set('equipment', equipment);
  if (verified) filters.set('verified', 'true');
  if (point) {
    filters.set('lat', String(point.lat));
    filters.set('lng', String(point.lng));
    filters.set('radius', String(nearbyRadiusMeters));
  }
  const mapFilters = new URLSearchParams(filters);
  if (!point && mapBounds) {
    for (const [key, value] of Object.entries(mapBounds)) mapFilters.set(key, value.toFixed(6));
  }
  const mapKey = point || mapBounds ? mapFilters.toString() : null;
  filters.set('page', String(page));
  const listKey = filters.toString();

  const [list, setList] = useState<{ key: string; data: VenuePageData | null }>();
  const [map, setMap] = useState<{ key: string; data: VenueGeoJSON | null }>();

  useEffect(() => {
    const controller = new AbortController();
    venueRequest<EquipmentType[]>('/equipment', controller.signal)
      .then(setEquipmentTypes)
      .catch(() => { if (!controller.signal.aborted) setEquipmentError(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    venueRequest<VenuePageData>('?' + listKey, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setList({ key: listKey, data }); })
      .catch(() => { if (!controller.signal.aborted) setList({ key: listKey, data: null }); });
    return () => controller.abort();
  }, [listKey]);

  useEffect(() => {
    if (mapKey === null) return;
    const controller = new AbortController();
    venueRequest<VenueGeoJSON>('/map?' + mapKey, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setMap({ key: mapKey, data }); })
      .catch(() => { if (!controller.signal.aborted) setMap({ key: mapKey, data: null }); });
    return () => controller.abort();
  }, [mapKey]);

  const openVenue = useCallback((id: number) => navigate(routes.venue(String(id))), [navigate]);

  function filterBy(key: 'q' | 'equipment' | 'verified', value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete('page');
      return next;
    }, { replace: true });
  }

  function setPage(nextPage: number) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (nextPage === 1) next.delete('page');
      else next.set('page', String(nextPage));
      return next;
    }, { replace: true });
  }

  async function locate() {
    if (!window.isSecureContext || !navigator.geolocation) {
      setManualAvailable(true);
      setMessage(texts.geolokatsiyaNedostupnaVyberitePloschadkuIzSpiska);
      return;
    }

    setLocationPending(true);
    setMessage(texts.opredelyaemMestopolozhenie);
    try {
      const { coords } = await locateNearby(navigator.geolocation);
      setManualAvailable(false);
      setManualPoint(false);
      setPoint({ lat: coords.latitude, lng: coords.longitude });
      setPage(1);
      const radius = nearbyRadiusMeters / 1000;
      setMessage(coords.accuracy >= nearbyRadiusMeters ? texts.nearApproximate(radius) : texts.ploschadkiVRadiuse(radius));
    } catch (error) {
      setManualAvailable(true);
      const code = locationErrorCode(error);
      setMessage(code === 1 ? texts.locationPermissionDenied
        : code === 3 ? texts.locationTimeout : texts.locationUnavailable);
    } finally {
      setLocationPending(false);
    }
  }

  const current = list?.key === listKey ? list : undefined;
  const mapResult = map?.key === mapKey ? map : undefined;
  const showLoading = useMinimumLoading(!current);
  const data = showLoading ? undefined : current?.data;

  return (
    <Page className="rise">
      <h1 className="h1">{texts.sportivnyePloschadki}</h1>
      <VenueFilters>
        <label className="col g16">
          <span>{texts.ulitsa}</span>
          <input className="input" value={query} maxLength={200}
            onChange={(event) => filterBy('q', event.target.value)} />
        </label>
        <label className={styles.equipmentField}>
          <span>{texts.oborudovanie}</span>
          <select className={`input ${styles.equipmentSelect}`} value={equipment}
            onChange={(event) => filterBy('equipment', event.target.value)}>
            <option value="">{texts.lyuboe}</option>
            {equipmentTypes.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={verified}
            onChange={(event) => filterBy('verified', event.target.checked ? '1' : '')} />
          <span>{texts.tolkoProverennye}</span>
        </label>
        <button type="button" className="btn ghost" disabled={locationPending} onClick={locate}>{texts.naytiRyadom}</button>
        {point && (
          <button type="button" className="btn ghost" onClick={() => {
            setPoint(null);
            setPage(1);
            setMessage('');
          }}>{texts.pokazatVse}</button>
        )}
      </VenueFilters>
      {message && <p role="status">{message}</p>}
      {manualAvailable && !locationPending && <p className="small muted">{texts.manualLocationHint}</p>}
      {equipmentError && <p role="alert">{texts.neUdalosZagruzitFiltrOborudovaniya}</p>}

      <VenueCatalog>
        <Stack className="g8" aria-label={texts.spisokPloschadok}>
          {showLoading && <LoadingState message={texts.zagruzhaemPloschadki} />}
          {!showLoading && current && !data && <p role="alert">{texts.neUdalosZagruzitSpisokPloschadok}</p>}
          {data?.total === 0 && (
            <p>{point ? texts.noNearbyVenues(nearbyRadiusMeters / 1000) : texts.poVybrannymFiltramPloschadokNet}</p>
          )}
          {data?.items.map((venue) => (
            <Link key={venue.id} className="card col g8" to={routes.venue(String(venue.id))}>
              <b>{venue.name}</b>
              {venue.distance_m != null && <span>{Math.round(venue.distance_m)}{texts.m}</span>}
              <span className="small muted">
                {venue.equipment.map((code) => venue.equipment_labels?.[code] ?? equipmentLabels[code] ?? code).join(', ') || texts.oborudovanieUtochnyaetsya}
              </span>
            </Link>
          ))}
          {data && data.total > 0 && (
            <nav className="col g8" aria-label={texts.stranitsyPloschadok}>
              <p>{texts.pokazano}{(data.page - 1) * data.page_size + 1}{texts.symbol}{(data.page - 1) * data.page_size + data.items.length}
                {texts.iz}{data.total.toLocaleString('ru-RU')}{texts.stranitsa}{data.page}{texts.iz}{data.total_pages}
              </p>
              <Inline className="g8">
                <button type="button" className="btn ghost" disabled={data.page <= 1}
                  onClick={() => setPage(data.page - 1)}>{texts.nazad}</button>
                <button type="button" className="btn ghost" disabled={data.page >= data.total_pages}
                  onClick={() => setPage(data.page + 1)}>{texts.dalee}</button>
              </Inline>
            </nav>
          )}
        </Stack>

        <CatalogMap>
          <MoscowVenueMap
            data={mapResult?.data}
            nearbyPoint={point}
            nearbyRadiusMeters={nearbyRadiusMeters}
            locationLabel={manualPoint ? texts.mapSearchPoint : texts.yourLocation}
            onManualLocation={manualAvailable && !locationPending ? (location) => {
              setManualAvailable(false);
              setManualPoint(true);
              setPoint(location);
              setPage(1);
              setMessage(texts.nearManual(nearbyRadiusMeters / 1000));
            } : undefined}
            onVenue={openVenue}
            onBoundsChange={setMapBounds}
          />
          {mapResult?.data?.truncated && <p role="status">{texts.priblizteKartuChtobyUvidetVsePloschadki}</p>}
          {mapResult && !mapResult.data && <p role="alert">{texts.neUdalosZagruzitTochkiVyberitePloschadku}</p>}
        </CatalogMap>
      </VenueCatalog>
    </Page>
  );
}
