"use client";

import React from "react";
import { Check, Plus } from "lucide-react";
import { useCompare } from "@/components/compare-context";

interface CompareButtonProps {
  codigo_unico: string;
  nombre_carrera: string;
  nombre_institucion: string;
  compact?: boolean;
}

export function CompareButton({
  codigo_unico,
  nombre_carrera,
  nombre_institucion,
  compact = false,
}: CompareButtonProps) {
  const { has, toggle, maxReached } = useCompare();
  const selected = has(codigo_unico);
  const disabled = !selected && maxReached;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() =>
        toggle({ codigo_unico, nombre_carrera, nombre_institucion })
      }
      title={
        disabled
          ? "Máximo 4 programas en el comparador"
          : selected
            ? "Quitar del comparador"
            : "Agregar al comparador"
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors border ${
        compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs sm:text-sm"
      } ${
        selected
          ? "bg-[#1B4FD8] !text-white border-[#1B4FD8] hover:bg-[#153EB0]"
          : disabled
            ? "bg-[#F3F1EC] text-[#7C7970] border-[#E6E3DC] cursor-not-allowed"
            : "bg-white text-[#141413] border-[#E6E3DC] hover:border-[#1B4FD8] hover:text-[#1B4FD8]"
      }`}
    >
      {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
      <span>{selected ? "En comparador" : "Comparar"}</span>
    </button>
  );
}
