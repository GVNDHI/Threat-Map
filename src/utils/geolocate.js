/**
 * geolocate.js — Static country name → { lat, lng } lookup.
 * Used on the frontend to map country names from events to globe coordinates.
 * No API key needed.
 */

const COUNTRY_GEO = {
  'Afghanistan':              { lat: 33.9391, lng: 67.7100 },
  'Albania':                  { lat: 41.1533, lng: 20.1683 },
  'Algeria':                  { lat: 28.0339, lng: 1.6596  },
  'Argentina':                { lat: -38.4161, lng: -63.6167 },
  'Australia':                { lat: -25.2744, lng: 133.7751 },
  'Austria':                  { lat: 47.5162, lng: 14.5501 },
  'Bangladesh':               { lat: 23.6850, lng: 90.3563 },
  'Belgium':                  { lat: 50.5039, lng: 4.4699  },
  'Brazil':                   { lat: -14.2350, lng: -51.9253 },
  'Bulgaria':                 { lat: 42.7339, lng: 25.4858 },
  'Canada':                   { lat: 56.1304, lng: -106.3468 },
  'Chile':                    { lat: -35.6751, lng: -71.5430 },
  'China':                    { lat: 35.8617, lng: 104.1954 },
  'Colombia':                 { lat: 4.5709,  lng: -74.2973 },
  'Croatia':                  { lat: 45.1000, lng: 15.2000 },
  'Czech Republic':           { lat: 49.8175, lng: 15.4730 },
  'Denmark':                  { lat: 56.2639, lng: 9.5018  },
  'Egypt':                    { lat: 26.8206, lng: 30.8025 },
  'Ethiopia':                 { lat: 9.1450,  lng: 40.4897 },
  'Finland':                  { lat: 61.9241, lng: 25.7482 },
  'France':                   { lat: 46.2276, lng: 2.2137  },
  'Germany':                  { lat: 51.1657, lng: 10.4515 },
  'Ghana':                    { lat: 7.9465,  lng: -1.0232 },
  'Greece':                   { lat: 39.0742, lng: 21.8243 },
  'Hungary':                  { lat: 47.1625, lng: 19.5033 },
  'India':                    { lat: 20.5937, lng: 78.9629 },
  'Indonesia':                { lat: -0.7893, lng: 113.9213 },
  'Iran':                     { lat: 32.4279, lng: 53.6880 },
  'Iraq':                     { lat: 33.2232, lng: 43.6793 },
  'Israel':                   { lat: 31.0461, lng: 34.8516 },
  'Italy':                    { lat: 41.8719, lng: 12.5674 },
  'Japan':                    { lat: 36.2048, lng: 138.2529 },
  'Jordan':                   { lat: 30.5852, lng: 36.2384 },
  'Kazakhstan':               { lat: 48.0196, lng: 66.9237 },
  'Kenya':                    { lat: -0.0236, lng: 37.9062 },
  'Malaysia':                 { lat: 4.2105,  lng: 101.9758 },
  'Mexico':                   { lat: 23.6345, lng: -102.5528 },
  'Morocco':                  { lat: 31.7917, lng: -7.0926 },
  'Netherlands':              { lat: 52.1326, lng: 5.2913  },
  'Nigeria':                  { lat: 9.0820,  lng: 8.6753  },
  'North Korea':              { lat: 40.3399, lng: 127.5101 },
  'Norway':                   { lat: 60.4720, lng: 8.4689  },
  'Pakistan':                 { lat: 30.3753, lng: 69.3451 },
  'Philippines':              { lat: 12.8797, lng: 121.7740 },
  'Poland':                   { lat: 51.9194, lng: 19.1451 },
  'Portugal':                 { lat: 39.3999, lng: -8.2245 },
  'Romania':                  { lat: 45.9432, lng: 24.9668 },
  'Russia':                   { lat: 61.5240, lng: 105.3188 },
  'Saudi Arabia':             { lat: 23.8859, lng: 45.0792 },
  'Singapore':                { lat: 1.3521,  lng: 103.8198 },
  'South Africa':             { lat: -30.5595, lng: 22.9375 },
  'South Korea':              { lat: 35.9078, lng: 127.7669 },
  'Spain':                    { lat: 40.4637, lng: -3.7492 },
  'Sweden':                   { lat: 60.1282, lng: 18.6435 },
  'Switzerland':              { lat: 46.8182, lng: 8.2275  },
  'Taiwan':                   { lat: 23.6978, lng: 120.9605 },
  'Thailand':                 { lat: 15.8700, lng: 100.9925 },
  'Turkey':                   { lat: 38.9637, lng: 35.2433 },
  'Ukraine':                  { lat: 48.3794, lng: 31.1656 },
  'United Arab Emirates':     { lat: 23.4241, lng: 53.8478 },
  'United Kingdom':           { lat: 55.3781, lng: -3.4360 },
  'United States':            { lat: 37.0902, lng: -95.7129 },
  'Uzbekistan':               { lat: 41.3775, lng: 64.5853 },
  'Venezuela':                { lat: 6.4238,  lng: -66.5897 },
  'Vietnam':                  { lat: 14.0583, lng: 108.2772 },
  'Unknown':                  { lat: 0,       lng: 0        },
  'Multiple':                 { lat: 0,       lng: 0        },
};

/**
 * Get lat/lng for a country name.
 * Returns { lat: 0, lng: 0 } if not found.
 */
export function getCountryCoords(countryName) {
  return COUNTRY_GEO[countryName] || { lat: 0, lng: 0 };
}

export default COUNTRY_GEO;
