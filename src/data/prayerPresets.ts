import type { AlAdhanMethod } from "@/types/api";

export interface CityPreset {
  id: string;
  city: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  recommendedMethodId: number;
}

export const CITY_PRESETS: ReadonlyArray<CityPreset> = [
  {
    id: "dhaka",
    city: "Dhaka",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    latitude: 23.8103,
    longitude: 90.4125,
    recommendedMethodId: 1,
  },
  {
    id: "chattogram",
    city: "Chattogram",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    latitude: 22.3569,
    longitude: 91.7832,
    recommendedMethodId: 1,
  },
  {
    id: "sylhet",
    city: "Sylhet",
    country: "Bangladesh",
    timezone: "Asia/Dhaka",
    latitude: 24.8949,
    longitude: 91.8687,
    recommendedMethodId: 1,
  },
  {
    id: "makkah",
    city: "Makkah",
    country: "Saudi Arabia",
    timezone: "Asia/Riyadh",
    latitude: 21.3891,
    longitude: 39.8579,
    recommendedMethodId: 4,
  },
  {
    id: "madinah",
    city: "Madinah",
    country: "Saudi Arabia",
    timezone: "Asia/Riyadh",
    latitude: 24.5247,
    longitude: 39.5692,
    recommendedMethodId: 4,
  },
  {
    id: "london",
    city: "London",
    country: "United Kingdom",
    timezone: "Europe/London",
    latitude: 51.5072,
    longitude: -0.1276,
    recommendedMethodId: 3,
  },
  {
    id: "new-york",
    city: "New York",
    country: "United States",
    timezone: "America/New_York",
    latitude: 40.7128,
    longitude: -74.006,
    recommendedMethodId: 2,
  },
  {
    id: "istanbul",
    city: "Istanbul",
    country: "Turkey",
    timezone: "Europe/Istanbul",
    latitude: 41.0082,
    longitude: 28.9784,
    recommendedMethodId: 13,
  },
  {
    id: "kuala-lumpur",
    city: "Kuala Lumpur",
    country: "Malaysia",
    timezone: "Asia/Kuala_Lumpur",
    latitude: 3.139,
    longitude: 101.6869,
    recommendedMethodId: 17,
  },
  {
    id: "toronto",
    city: "Toronto",
    country: "Canada",
    timezone: "America/Toronto",
    latitude: 43.6532,
    longitude: -79.3832,
    recommendedMethodId: 2,
  },
];

export const FALLBACK_ALADHAN_METHODS: ReadonlyArray<AlAdhanMethod> = [
  { id: 0, name: "Shia Ithna-Ashari, Leva Institute, Qum" },
  { id: 1, name: "University of Islamic Sciences, Karachi" },
  { id: 2, name: "Islamic Society of North America (ISNA)" },
  { id: 3, name: "Muslim World League" },
  { id: 4, name: "Umm Al-Qura University, Makkah" },
  { id: 5, name: "Egyptian General Authority of Survey" },
  { id: 7, name: "Institute of Geophysics, University of Tehran" },
  { id: 8, name: "Gulf Region" },
  { id: 9, name: "Kuwait" },
  { id: 10, name: "Qatar" },
  { id: 11, name: "Majlis Ugama Islam Singapura, Singapore" },
  { id: 12, name: "Union Organization Islamic de France" },
  { id: 13, name: "Diyanet İşleri Başkanlığı, Turkey" },
  { id: 14, name: "Spiritual Administration of Muslims of Russia" },
  { id: 15, name: "Moonsighting Committee Worldwide" },
  { id: 16, name: "Dubai (experimental)" },
  { id: 17, name: "Jabatan Kemajuan Islam Malaysia (JAKIM)" },
  { id: 18, name: "Tunisia" },
  { id: 19, name: "Algeria" },
  { id: 20, name: "Kementerian Agama Republik Indonesia" },
  { id: 21, name: "Morocco" },
  { id: 22, name: "Comunidade Islamica de Lisboa" },
  { id: 23, name: "Ministry of Awqaf, Islamic Affairs and Holy Places, Jordan" },
];
