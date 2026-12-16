"use client";

import { Input } from "@/components/ui/input";
import { DEPARTMENTS } from "@/lib/departments";
import { cn } from "@/lib/utils";

const OTHER = "__outro";

/** Escolha de departamento com logos + "Outro" (texto livre). `value` é o slug ou o nome digitado. */
export function DepartmentPicker({
  value,
  onChange,
  preferred = [],
}: {
  value: string;
  onChange: (value: string) => void;
  preferred?: string[];
}) {
  const known = DEPARTMENTS.some((d) => d.slug === value);
  const isOther = value !== "" && !known;
  const options = [...DEPARTMENTS].sort(
    (a, b) => Number(preferred.includes(b.slug)) - Number(preferred.includes(a.slug)),
  );

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((d) => (
          <button
            key={d.slug}
            type="button"
            aria-pressed={value === d.slug}
            onClick={() => onChange(d.slug)}
            className={cn(
              "flex items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1 text-xs font-semibold",
              value === d.slug ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- logo local */}
            <img src={d.logo} alt="" className="size-7 rounded-full border bg-white object-cover" />
            {d.name}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={isOther || value === OTHER}
          onClick={() => onChange(OTHER)}
          className={cn(
            "rounded-full border-2 px-3 py-1 text-xs font-semibold",
            isOther || value === OTHER ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
          )}
        >
          Outro
        </button>
      </div>
      {(isOther || value === OTHER) && (
        <Input
          className="mt-2"
          value={value === OTHER ? "" : value}
          onChange={(e) => onChange(e.target.value || OTHER)}
          placeholder="Nome do departamento"
          maxLength={60}
        />
      )}
    </div>
  );
}

/** Valor final para salvar ("" quando escolheu Outro e não digitou). */
export function departmentValue(value: string) {
  return value === OTHER ? "" : value;
}
