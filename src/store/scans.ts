import { create } from "zustand";
import type { ScanRecord } from "@/lib/storage/scan-registry";
import {
  deleteScan as deleteScanInDb,
  listScans,
  saveScan,
} from "@/lib/storage/scan-registry";

type ScansState = {
  scans: ScanRecord[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  upsert: (record: ScanRecord) => Promise<void>;
  remove: (scanId: string) => Promise<void>;
};

export const useScansStore = create<ScansState>((set, get) => ({
  scans: [],
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return;
    const scans = await listScans();
    set({ scans, hydrated: true });
  },
  upsert: async (record) => {
    await saveScan(record);
    set((s) => ({
      scans: [record, ...s.scans.filter((x) => x.scanId !== record.scanId)],
    }));
  },
  remove: async (scanId) => {
    await deleteScanInDb(scanId);
    set((s) => ({ scans: s.scans.filter((x) => x.scanId !== scanId) }));
  },
}));
