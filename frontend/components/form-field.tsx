import { useId } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/**
 * Label + kontrol + pesan error yang saling terhubung.
 * `<FormField label="Email" error={errors.email}>{(field) => <Input {...field} name="email" />}</FormField>`
 */
export function FormField({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: (field: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(error ? { id, "aria-invalid": true, "aria-describedby": errorId } : { id })}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
