"use client";

import { useRef } from "react";
import { FaImage } from "react-icons/fa";

const imageTypes = ["image/png", "image/jpeg", "image/webp"];
const bytesPerMegabyte = 1024 * 1024;

export default function BannerImagePicker({
  id,
  label,
  width,
  height,
  disabled,
  errorId,
  maxSourceSizeMb = 5,
  onSelect,
  onError,
}: {
  id?: string;
  label: string;
  width: number;
  height: number;
  disabled?: boolean;
  errorId?: string;
  maxSourceSizeMb?: number;
  onSelect: (file: File) => void;
  onError: (message: string) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <>
      <button
        id={id ? `${id}-picker` : undefined}
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={disabled}
        aria-describedby={errorId}
        className="group flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 px-6 py-8 transition-all hover:border-red-500 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 transition-colors group-hover:bg-red-100">
          <FaImage aria-hidden className="h-5 w-5 text-gray-400 transition-colors group-hover:text-red-500" />
        </span>
        <span className="text-center">
          <span className="block text-sm font-medium text-gray-700 group-hover:text-red-600">{label}</span>
          <span className="mt-1 block text-xs text-gray-500">
            PNG, JPG, WebP (file sumber maks. {maxSourceSizeMb} MB) · Ukuran hasil {width} × {height} px
          </span>
          <span className="mt-1 block text-xs font-medium text-red-600">
            Crop, geser, zoom, dan putar gambar sebelum digunakan
          </span>
        </span>
      </button>
      <input
        id={id}
        type="file"
        ref={fileInput}
        accept={imageTypes.join(",")}
        hidden
        disabled={disabled}
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (!file) return;
          if (!imageTypes.includes(file.type) || file.size === 0) {
            onError("Pilih gambar JPG, PNG, atau WebP yang valid.");
            return;
          }
          if (file.size > maxSourceSizeMb * bytesPerMegabyte) {
            onError(`Ukuran file sumber maksimal ${maxSourceSizeMb} MB.`);
            return;
          }
          onSelect(file);
        }}
      />
    </>
  );
}
