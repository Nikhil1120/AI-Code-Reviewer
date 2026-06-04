"use client";

import { MODES, type ModeId } from "@/utils/prompts";

type Props = {
  value: ModeId;
  onChange: (v: ModeId) => void;
};

export default function ModeSelector({ value, onChange }: Props) {
  const current = MODES.find((m) => m.id === value);
  return (
    <>
      <label htmlFor="mode">Mode</label>
      <select
        id="mode"
        value={value}
        onChange={(e) => onChange(e.target.value as ModeId)}
        title={current?.description}
      >
        {MODES.map((m) => (
          <option key={m.id} value={m.id} title={m.description}>
            {m.label}
          </option>
        ))}
      </select>
    </>
  );
}
