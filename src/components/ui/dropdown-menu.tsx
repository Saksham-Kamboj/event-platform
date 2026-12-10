"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from "lucide-react";

/** Renders the dropdown menu component. */
function DropdownMenu({
  ...props
}: Readonly<React.ComponentProps<typeof DropdownMenuPrimitive.Root>>) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

/** Renders the dropdown menu portal component. */
function DropdownMenuPortal({
  ...props
}: Readonly<React.ComponentProps<typeof DropdownMenuPrimitive.Portal>>) {
  return (
    <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
  );
}

/** Renders the dropdown menu trigger component. */
function DropdownMenuTrigger({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return (
    <DropdownMenuPrimitive.Trigger
      data-slot="dropdown-menu-trigger"
      {...props}
    />
  );
}

/** Renders the dropdown menu content component. */
function DropdownMenuContent({
  className,
  align = "start",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:overflow-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

/** Renders the dropdown menu group component. */
function DropdownMenuGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return (
    <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
  );
}

/** Renders the dropdown menu item component. */
function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  inset?: boolean;
  variant?: "default" | "destructive";
}) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item relative flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className,
      )}
      {...props}
    />
  );
}

/** Renders the dropdown menu checkbox item component. */
function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

/** Renders the dropdown menu radio group component. */
function DropdownMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return (
    <DropdownMenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  );
}

/** Renders the dropdown menu radio item component. */
function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  );
}

/** Renders the dropdown menu label component. */
function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7",
        className,
      )}
      {...props}
    />
  );
}

/** Renders the dropdown menu separator component. */
function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

/** Renders the dropdown menu shortcut component. */
function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Renders the dropdown menu sub component. */
function DropdownMenuSub({
  ...props
}: Readonly<React.ComponentProps<typeof DropdownMenuPrimitive.Sub>>) {
  return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />;
}

/** Renders the dropdown menu sub trigger component. */
function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto" />
    </DropdownMenuPrimitive.SubTrigger>
  );
}

/** Renders the dropdown menu sub content component. */
function DropdownMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  return (
    <DropdownMenuPrimitive.SubContent
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "z-50 min-w-24 origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-md bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className,
      )}
      {...props}
    />
  );
}

type PickerOption = { value: string; label: React.ReactNode };
type PickerContextValue = {
  value: string;
  setValue: (value: string) => void;
  options: PickerOption[];
  disabled: boolean;
};

const PickerContext = React.createContext<PickerContextValue | null>(null);

/** Collects the picker options values from the provided content. */
function collectPickerOptions(children: React.ReactNode): PickerOption[] {
  const options: PickerOption[] = [];
  React.Children.forEach(children, (child) => {
    if (
      !React.isValidElement<{
        value?: string;
        children?: React.ReactNode;
        label?: React.ReactNode;
      }>(child)
    ) {
      return;
    }
    if (typeof child.props.value === "string") {
      options.push({
        value: child.props.value,
        label: child.props.label ?? child.props.children,
      });
    } else if (child.props.children) {
      options.push(...collectPickerOptions(child.props.children));
    }
  });
  return options;
}

/** Provides picker context to the component that calls this hook. */
function usePickerContext() {
  const context = React.useContext(PickerContext);
  if (!context) {
    throw new Error("Picker items must be used inside DropdownMenuPicker");
  }
  return context;
}

/** Renders the dropdown menu picker component. */
function DropdownMenuPicker({
  children,
  value,
  defaultValue = "",
  onValueChange,
  name,
  required,
  disabled = false,
}: Readonly<{
  children: React.ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}>) {
  const [localValue, setLocalValue] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const selectedValue = value ?? localValue;
  const options = React.useMemo(
    () => collectPickerOptions(children),
    [children],
  );
  /** Updates the value value. */
  const setValue = React.useCallback(
    (nextValue: string) => {
      if (value === undefined) setLocalValue(nextValue);
      onValueChange?.(nextValue);
    },
    [onValueChange, value],
  );
  const contextValue = React.useMemo(
    () => ({ value: selectedValue, setValue, options, disabled }),
    [selectedValue, setValue, options, disabled],
  );

  return (
    <PickerContext.Provider value={contextValue}>
      <DropdownMenu
        open={!disabled && open}
        onOpenChange={(nextOpen) => {
          if (!disabled) setOpen(nextOpen);
        }}
      >
        {children}
        {name && (
          <input
            type="hidden"
            name={name}
            value={selectedValue}
            data-required={required || undefined}
          />
        )}
      </DropdownMenu>
    </PickerContext.Provider>
  );
}

/** Renders the dropdown menu picker group component. */
function DropdownMenuPickerGroup({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <DropdownMenuGroup>{children}</DropdownMenuGroup>;
}

/** Renders the dropdown menu picker value component. */
function DropdownMenuPickerValue({
  placeholder,
  className,
}: Readonly<{
  placeholder?: string;
  className?: string;
}>) {
  const { value, options } = usePickerContext();
  const selected = options.find((option) => option.value === value);
  return (
    <span className={cn("min-w-0 truncate", className)}>
      {selected?.label ?? placeholder ?? value}
    </span>
  );
}

/** Renders the dropdown menu picker trigger component. */
function DropdownMenuPickerTrigger({
  className,
  size = "default",
  children,
  disabled,
  ...props
}: React.ComponentProps<"button"> & { size?: "sm" | "default" }) {
  const picker = usePickerContext();
  return (
    <DropdownMenuTrigger asChild>
      <button
        type="button"
        data-size={size}
        disabled={disabled ?? picker.disabled}
        className={cn(
          "flex h-8 w-fit items-center justify-between gap-1.5 rounded-md border border-input bg-transparent py-1 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon
          className="size-4 text-muted-foreground"
          aria-hidden="true"
        />
      </button>
    </DropdownMenuTrigger>
  );
}

/** Renders the dropdown menu picker content component. */
function DropdownMenuPickerContent({
  className,
  children,
  align = "start",
  side,
}: Readonly<{
  className?: string;
  children: React.ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
}>) {
  return (
    <DropdownMenuContent
      align={align}
      side={side}
      className={cn("max-h-72 min-w-36 overflow-y-auto", className)}
    >
      {children}
    </DropdownMenuContent>
  );
}

/** Renders the dropdown menu picker label component. */
function DropdownMenuPickerLabel({
  className,
  children,
}: Readonly<{
  className?: string;
  children: React.ReactNode;
}>) {
  return (
    <DropdownMenuLabel className={className}>{children}</DropdownMenuLabel>
  );
}

/** Renders the dropdown menu picker item component. */
function DropdownMenuPickerItem({
  value,
  children,
  className,
  disabled,
}: Readonly<{
  value: string;
  label?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}>) {
  const context = usePickerContext();
  const selected = context.value === value;
  return (
    <DropdownMenuItem
      disabled={disabled}
      onSelect={() => context.setValue(value)}
      className={cn("w-full justify-between", className)}
    >
      {children}
      {selected && <CheckIcon aria-hidden="true" />}
    </DropdownMenuItem>
  );
}

/** Renders the dropdown menu picker separator component. */
function DropdownMenuPickerSeparator({
  className,
}: Readonly<{ className?: string }>) {
  return <DropdownMenuSeparator className={className} />;
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerGroup,
  DropdownMenuPickerItem,
  DropdownMenuPickerLabel,
  DropdownMenuPickerSeparator,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
};
