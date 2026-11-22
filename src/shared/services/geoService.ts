import { COUNTRIES, CountryInfo, COUNTRY_NAMES } from '../data/geo/countries';
import { COUNTRY_ADMIN_LABELS, DEFAULT_ADMIN_LABELS, CountryAdminLabels } from '../data/geo/adminLabels';
import { GLOBAL_STATES } from '../data/geo/states';
import { GLOBAL_DISTRICTS } from '../data/geo/districts';
import { GLOBAL_TALUKAS } from '../data/geo/talukas';
import { GLOBAL_VILLAGES } from '../data/geo/villages';
import { fetchDistrictData } from './indiaPostalService';
import { INDIAN_STATES } from '../data/indianStates';
import { INDIAN_DISTRICTS } from '../data/indianDistricts';

// Re-export existing constants to preserve 100% backward compatibility
export { INDIAN_STATES, INDIAN_DISTRICTS };

export interface GeoHierarchyData {
  countries: string[];
  states: string[];
  districts: string[];
  talukas: string[];
  villages: string[];
  pincodes: string[];
  labels: CountryAdminLabels;
  levelsCount: number;
}

class GeoService {
  private cache = new Map<string, string[]>();

  /**
   * Get all supported sovereign countries worldwide
   */
  getCountries(): CountryInfo[] {
    return COUNTRIES;
  }

  /**
   * Get all country names as a sorted array
   */
  getCountryNames(): string[] {
    return COUNTRY_NAMES;
  }

  /**
   * Get country-specific administrative tier labels
   */
  getCountryLabels(country: string): CountryAdminLabels {
    if (!country) return DEFAULT_ADMIN_LABELS;
    return COUNTRY_ADMIN_LABELS[country] || DEFAULT_ADMIN_LABELS;
  }

  /**
   * Get number of administrative tiers supported for this country (1 to 4)
   */
  getCountryLevelsCount(country: string): number {
    if (!country) return 4;
    const found = COUNTRIES.find((c) => c.name.toLowerCase() === country.toLowerCase().trim());
    return found ? found.levelsCount : 4;
  }

  /**
   * Level 1: Get States / Provinces / Regions for a given country
   */
  getStates(country: string): string[] {
    const key = (country || 'India').trim();
    const states = GLOBAL_STATES[key];
    if (states && states.length > 0) return states;

    // Case-insensitive match fallback
    const matchedKey = Object.keys(GLOBAL_STATES).find(
      (k) => k.toLowerCase() === key.toLowerCase(),
    );
    return matchedKey ? GLOBAL_STATES[matchedKey] : [];
  }

  /**
   * Level 2: Get Districts / Counties for a given country and state
   */
  getDistricts(country: string, state: string): string[] {
    const cKey = (country || 'India').trim();
    const sKey = (state || '').trim();
    if (!sKey) return [];

    const countryDistricts = GLOBAL_DISTRICTS[cKey];
    if (countryDistricts && countryDistricts[sKey]) {
      return countryDistricts[sKey];
    }

    // Fallback: check India directly if country match was fuzzy
    if (cKey.toLowerCase() === 'india' && INDIAN_DISTRICTS[sKey]) {
      return INDIAN_DISTRICTS[sKey];
    }

    // Case-insensitive lookup
    const matchedCountry = Object.keys(GLOBAL_DISTRICTS).find(
      (k) => k.toLowerCase() === cKey.toLowerCase(),
    );
    if (matchedCountry) {
      const stateMap = GLOBAL_DISTRICTS[matchedCountry];
      const matchedState = Object.keys(stateMap).find(
        (k) => k.toLowerCase() === sKey.toLowerCase(),
      );
      if (matchedState) return stateMap[matchedState];
    }

    return [];
  }

  /**
   * Level 3: Get Talukas / Tehsils / Sub-districts / Townships
   * Merges local verified dataset with live postal API for India
   */
  async getTalukas(country: string, state: string, district: string): Promise<string[]> {
    const cKey = (country || 'India').trim();
    const sKey = (state || '').trim();
    const dKey = (district || '').trim();
    if (!dKey) return [];

    const cacheKey = `talukas:${cKey}:${sKey}:${dKey}`.toLowerCase();
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const set = new Set<string>();

    // 1. Check local static database
    const countryMap = GLOBAL_TALUKAS[cKey] || (cKey.toLowerCase() === 'india' ? GLOBAL_TALUKAS['India'] : undefined);
    if (countryMap) {
      const stateMap = countryMap[sKey] || countryMap[Object.keys(countryMap).find((k) => k.toLowerCase() === sKey.toLowerCase()) || ''];
      if (stateMap) {
        const dMatch = Object.keys(stateMap).find((k) => k.toLowerCase() === dKey.toLowerCase());
        const localTalukas = dMatch ? stateMap[dMatch] : stateMap[dKey];
        if (localTalukas) {
          localTalukas.forEach((t) => set.add(t));
        }
      }
    }

    // 2. For India, fetch from live Indian postal API to complement
    if (cKey.toLowerCase() === 'india') {
      try {
        const postalData = await fetchDistrictData(dKey);
        if (postalData?.talukas?.length) {
          postalData.talukas.forEach((t) => {
            if (t && t !== 'NA') set.add(t);
          });
        }
      } catch {
        // Fall back gracefully to local set
      }
    }

    const result = Array.from(set).sort();
    if (result.length > 0) {
      this.cache.set(cacheKey, result);
    }
    return result;
  }

  /**
   * Level 4: Get Villages / Towns / Localities
   * Merges local verified database with live postal API for India
   */
  async getVillages(country: string, state: string, district: string, taluka: string): Promise<string[]> {
    const cKey = (country || 'India').trim();
    const sKey = (state || '').trim();
    const dKey = (district || '').trim();
    const tKey = (taluka || '').trim();
    if (!tKey) return [];

    const cacheKey = `villages:${cKey}:${sKey}:${dKey}:${tKey}`.toLowerCase();
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const set = new Set<string>();

    // 1. Check local static database
    const countryMap = GLOBAL_VILLAGES[cKey] || (cKey.toLowerCase() === 'india' ? GLOBAL_VILLAGES['India'] : undefined);
    if (countryMap) {
      const stateMatch = Object.keys(countryMap).find((k) => k.toLowerCase() === sKey.toLowerCase()) || sKey;
      const stateMap = countryMap[stateMatch];
      if (stateMap) {
        const distMatch = Object.keys(stateMap).find((k) => k.toLowerCase() === dKey.toLowerCase()) || dKey;
        const distMap = stateMap[distMatch];
        if (distMap) {
          const talukaMatch = Object.keys(distMap).find((k) => k.toLowerCase() === tKey.toLowerCase()) || tKey;
          const villages = distMap[talukaMatch];
          if (villages) {
            villages.forEach((v) => set.add(v));
          }
        }
      }
    }

    // 2. For India, fetch from postal API for this taluka
    if (cKey.toLowerCase() === 'india' && dKey) {
      try {
        const postalData = await fetchDistrictData(dKey);
        const matchTaluka = Object.keys(postalData.villagesByTaluka).find(
          (k) => k.toLowerCase() === tKey.toLowerCase(),
        );
        if (matchTaluka && postalData.villagesByTaluka[matchTaluka]?.length) {
          postalData.villagesByTaluka[matchTaluka].forEach((v) => set.add(v));
        }
      } catch {
        // Fall back gracefully
      }
    }

    const result = Array.from(set).sort();
    if (result.length > 0) {
      this.cache.set(cacheKey, result);
    }
    return result;
  }

  /**
   * Get postal codes / pincodes for a district or taluka
   */
  async getPincodes(country: string, state: string, district: string, taluka?: string): Promise<string[]> {
    const cKey = (country || 'India').trim();
    const dKey = (district || '').trim();
    const tKey = (taluka || '').trim();
    if (!dKey) return [];

    if (cKey.toLowerCase() === 'india') {
      try {
        const postalData = await fetchDistrictData(dKey);
        if (tKey && postalData.pincodesByTaluka[tKey]?.length) {
          return postalData.pincodesByTaluka[tKey];
        }
        return postalData.pincodes || [];
      } catch {
        return [];
      }
    }

    return [];
  }
}

export const geoService = new GeoService();
