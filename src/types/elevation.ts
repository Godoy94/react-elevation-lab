export interface Place {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
  country: string;
  admin1: string;
  featureCode: string;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
  elevation: number;
  distanceKm: number;
}

export interface ProfileStats {
  min: number;
  max: number;
  start: number;
  end: number;
  gain: number;
  loss: number;
  distanceKm: number;
  maxGrade: number;
}

export interface SavedRoute {
  id: string;
  from: Place;
  to: Place;
}
