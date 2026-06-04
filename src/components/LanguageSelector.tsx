"use client";

import { LANGUAGES } from "@/utils/languages";

type Props = {
  value: string;
  onChange: (v: string) => void;
};

export default function LanguageSelector({ value, onChange }: Props) {
  return (
    <>
      <label htmlFor="language">Language</label>
      <select
        id="language"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {LANGUAGES.map((l, i) => (
          <option key={`${l.id}-${i}`} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
    </>
  );
}
