export interface CityEntry {
  city: string;
  state: string;
}

export const TERM_OR_LEVEL_OPTIONS: readonly string[] = [
  'Foundation Level',
  'Diploma Level (Programming)',
  'Diploma Level (Data Science)',
  'Diploma Level (Electronic Systems)',
  'BSc Degree Level',
  'BS Degree Level',
] as const;

export const INDIAN_STATES: readonly string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

export const INDIAN_CITIES: readonly CityEntry[] = [
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Delhi', state: 'Delhi' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Thiruvananthapuram', state: 'Kerala' },
  { city: 'Kozhikode', state: 'Kerala' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Madurai', state: 'Tamil Nadu' },
  { city: 'Tiruchirappalli', state: 'Tamil Nadu' },
  { city: 'Salem', state: 'Tamil Nadu' },
  { city: 'Vellore', state: 'Tamil Nadu' },
  { city: 'Noida', state: 'Uttar Pradesh' },
  { city: 'Greater Noida', state: 'Uttar Pradesh' },
  { city: 'Ghaziabad', state: 'Uttar Pradesh' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Kanpur', state: 'Uttar Pradesh' },
  { city: 'Varanasi', state: 'Uttar Pradesh' },
  { city: 'Prayagraj', state: 'Uttar Pradesh' },
  { city: 'Agra', state: 'Uttar Pradesh' },
  { city: 'Meerut', state: 'Uttar Pradesh' },
  { city: 'Gurugram', state: 'Haryana' },
  { city: 'Faridabad', state: 'Haryana' },
  { city: 'Chandigarh', state: 'Chandigarh' },
  { city: 'Mohali', state: 'Punjab' },
  { city: 'Ludhiana', state: 'Punjab' },
  { city: 'Amritsar', state: 'Punjab' },
  { city: 'Jalandhar', state: 'Punjab' },
  { city: 'Dehradun', state: 'Uttarakhand' },
  { city: 'Shimla', state: 'Himachal Pradesh' },
  { city: 'Indore', state: 'Madhya Pradesh' },
  { city: 'Bhopal', state: 'Madhya Pradesh' },
  { city: 'Jabalpur', state: 'Madhya Pradesh' },
  { city: 'Gwalior', state: 'Madhya Pradesh' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'Nashik', state: 'Maharashtra' },
  { city: 'Thane', state: 'Maharashtra' },
  { city: 'Navi Mumbai', state: 'Maharashtra' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Vadodara', state: 'Gujarat' },
  { city: 'Rajkot', state: 'Gujarat' },
  { city: 'Gandhinagar', state: 'Gujarat' },
  { city: 'Udaipur', state: 'Rajasthan' },
  { city: 'Jodhpur', state: 'Rajasthan' },
  { city: 'Kota', state: 'Rajasthan' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Gaya', state: 'Bihar' },
  { city: 'Ranchi', state: 'Jharkhand' },
  { city: 'Jamshedpur', state: 'Jharkhand' },
  { city: 'Dhanbad', state: 'Jharkhand' },
  { city: 'Bhubaneswar', state: 'Odisha' },
  { city: 'Cuttack', state: 'Odisha' },
  { city: 'Rourkela', state: 'Odisha' },
  { city: 'Raipur', state: 'Chhattisgarh' },
  { city: 'Bilaspur', state: 'Chhattisgarh' },
  { city: 'Guwahati', state: 'Assam' },
  { city: 'Shillong', state: 'Meghalaya' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { city: 'Vijayawada', state: 'Andhra Pradesh' },
  { city: 'Guntur', state: 'Andhra Pradesh' },
  { city: 'Tirupati', state: 'Andhra Pradesh' },
  { city: 'Warangal', state: 'Telangana' },
  { city: 'Mysuru', state: 'Karnataka' },
  { city: 'Mangaluru', state: 'Karnataka' },
  { city: 'Hubballi', state: 'Karnataka' },
  { city: 'Panaji', state: 'Goa' },
  { city: 'Margao', state: 'Goa' },
  { city: 'Puducherry', state: 'Puducherry' },
  { city: 'Srinagar', state: 'Jammu and Kashmir' },
  { city: 'Jammu', state: 'Jammu and Kashmir' },
  { city: 'Siliguri', state: 'West Bengal' },
  { city: 'Durgapur', state: 'West Bengal' },
  { city: 'Kharagpur', state: 'West Bengal' },
] as const;

export function filterCities(query: string, limit = 6): CityEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts: CityEntry[] = [];
  const contains: CityEntry[] = [];
  for (const entry of INDIAN_CITIES) {
    const lower = entry.city.toLowerCase();
    if (lower === q && starts.length === 0) {
      starts.unshift(entry);
    } else if (lower.startsWith(q)) {
      starts.push(entry);
    } else if (lower.includes(q) || entry.state.toLowerCase().startsWith(q)) {
      contains.push(entry);
    }
  }
  return [...starts, ...contains].slice(0, limit);
}

export function findStateForCity(cityName: string): string | null {
  const q = cityName.trim().toLowerCase();
  if (!q) return null;
  const match = INDIAN_CITIES.find((entry) => entry.city.toLowerCase() === q);
  return match ? match.state : null;
}

export function filterStates(query: string, limit = 6): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDIAN_STATES.slice(0, limit);
  const starts: string[] = [];
  const contains: string[] = [];
  for (const state of INDIAN_STATES) {
    const lower = state.toLowerCase();
    if (lower.startsWith(q)) {
      starts.push(state);
    } else if (lower.includes(q)) {
      contains.push(state);
    }
  }
  return [...starts, ...contains].slice(0, limit);
}
