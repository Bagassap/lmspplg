"use client";

import { KeyRound, Users } from "lucide-react";

export type TabDataSiswa = "data" | "password";

const GRADIEN = "linear-gradient(135deg, #2D0281 0%, #3E03B3 45%, #7C3AED 100%)";

export function DataSiswaTab({ value, onChange }: { value: TabDataSiswa; onChange: (v: TabDataSiswa) => void }) {
  return (
    <div className="mb-4 px-1 lg:mb-4">
      <div className="inline-flex w-full gap-1 rounded-2xl bg-white p-1 shadow-sm dark:bg-slate-800 lg:w-auto">
        {([["data", "Data Siswa", Users], ["password", "Manajemen Password", KeyRound]] as const).map(([key, label, Ikon]) => {
          const aktif = value === key;
          return (
            <button key={key} type="button" data-keep-style onClick={() => onChange(key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors lg:flex-none lg:px-5 ${aktif ? "text-white shadow-sm" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}
              style={aktif ? { background: GRADIEN } : undefined}>
              <Ikon size={15} className="shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
