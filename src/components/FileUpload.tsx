"use client";

import styles from "@/styles/Review.module.css";
import { languageFromFilename } from "@/utils/languages";

type Props = {
  onFile: (args: { code: string; language: string | null; filename: string }) => void;
};

export default function FileUpload({ onFile }: Props) {
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      alert("File too large (max ~200 KB). Try a smaller snippet.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const code = String(reader.result ?? "");
      onFile({
        code,
        language: languageFromFilename(file.name),
        filename: file.name,
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <label className={`btn btn-ghost ${styles.uploadBtn}`}>
      Upload file
      <input
        type="file"
        accept=".js,.jsx,.ts,.tsx,.py,.java,.cpp,.cc,.cxx,.hpp,.h"
        onChange={handleChange}
      />
    </label>
  );
}
