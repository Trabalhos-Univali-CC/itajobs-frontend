"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { LuEye, LuEyeOff, LuLock } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { cn } from "@/utils/utils";

type InputProps = ComponentProps<"input"> & {
  label?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  addonEnd?: ReactNode;
  showPasswordToggle?: boolean;
  fieldClassName?: string;
};

export function Input({ id, name, className, fieldClassName, type, label, description, icon, addonEnd, showPasswordToggle = true, disabled, readOnly, "aria-describedby": describedBy, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  const toggle = password && showPasswordToggle;
  const leading = icon === undefined && password ? <LuLock /> : icon;
  const decorated = !!leading || !!addonEnd || toggle;
  const VisibilityIcon = visible ? LuEyeOff : LuEye;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const input = (
    <InputPrimitive
      {...props}
      id={inputId}
      name={name ?? (label ? inputId : undefined)}
      type={password && toggle && visible ? "text" : type}
      disabled={disabled}
      readOnly={readOnly}
      aria-describedby={[describedBy, descriptionId].filter(Boolean).join(" ") || undefined}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        decorated ? "h-full flex-1 rounded-none border-0 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent" : className,
        decorated && leading && "pl-1.5",
        decorated && (toggle || addonEnd) && "pr-1.5",
      )}
    />
  );
  const control = decorated ? (
    <div
      data-slot="input-wrapper"
      role="group"
      className={cn(
        "group/input relative flex h-11 w-full min-w-0 items-center rounded-lg border border-input transition-[border-color,box-shadow] duration-200 outline-none hover:border-ring/40 has-disabled:bg-input/50 has-disabled:opacity-50 has-[[data-slot=input]:focus-visible]:border-ring has-[[data-slot=input]:focus-visible]:ring-3 has-[[data-slot=input]:focus-visible]:ring-ring/50 has-[[data-slot=input][aria-invalid=true]]:border-destructive has-[[data-slot=input][aria-invalid=true]]:ring-3 has-[[data-slot=input][aria-invalid=true]]:ring-destructive/20 dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot=input][aria-invalid=true]]:ring-destructive/40",
        readOnly && "bg-muted/60 hover:border-input",
        className,
      )}
    >
      {leading && <label htmlFor={inputId} aria-hidden className="flex h-full shrink-0 cursor-text items-center pl-2 text-muted-foreground transition-colors group-focus-within/input:text-primary [&>svg]:size-4 [&>svg]:transition-transform group-focus-within/input:[&>svg]:scale-110">{leading}</label>}
      {input}
      {(toggle || addonEnd) && <div data-slot="input-addon" className="flex shrink-0 items-center gap-2 pr-2 text-muted-foreground group-focus-within/input:text-primary [&>svg]:size-4">
        {toggle && <Button type="button" variant="ghost" size="icon-xs" disabled={disabled} aria-label={visible ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visible} aria-controls={inputId} onClick={() => setVisible((current) => !current)}>
          <VisibilityIcon className="size-4" />
        </Button>}
        {addonEnd}
      </div>}
    </div>
  ) : input;

  return label || description ? (
    <Field className={fieldClassName} data-disabled={disabled || undefined}>
      {label && <FieldLabel htmlFor={inputId}>{label}</FieldLabel>}
      {control}
      {description && <FieldDescription id={descriptionId} className="text-xs">{description}</FieldDescription>}
    </Field>
  ) : control;
}
