"use client";

/**
 * CheckboxField, shared lab toggle.
 *
 * One labelled checkbox row used by the Khelo panels that need a
 * boolean toggle, so the touch target, accent colour, and label
 * spacing stay identical across labs.
 */

interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckboxField({ label, checked, onChange }: CheckboxFieldProps) {
  return (
    <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-base text-foreground">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 accent-[#818cf8]"
      />
      <span>{label}</span>
    </label>
  );
}
