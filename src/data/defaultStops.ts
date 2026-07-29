import { Stop } from "@/types";
import stopsData from "./stops.json";

/** Default Kochi metro delivery route — deliberately naive order for demo. */
export const kochiDefaultStops: Stop[] = stopsData.default;

/** Kochi metro centre — used when scattering new stops on the map. */
export const KOCHI_CENTER = { lat: 9.985, lng: 76.29 };
