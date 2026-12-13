import * as React from "react"
import * as SwitchPrimitives from "@radix-ui/react-switch"
import { cn } from "@/lib/utils"
import { useLocalStorage } from "@/hooks/useLocalStorage"
import { Check, X } from "lucide-react"

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => {
  const [settings] = useLocalStorage('settings', { language: 'en' })
  const isRTL = settings.language === 'ar'

  return (
  <SwitchPrimitives.Root
    className={cn(
        "group relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-slate-300 dark:focus-visible:ring-offset-slate-950",
        "bg-slate-200 dark:bg-slate-700",
        "data-[state=checked]:bg-blue-600 dark:data-[state=checked]:bg-blue-600",
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
          "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform duration-200 ease-in-out dark:bg-slate-950",
          "data-[state=checked]:bg-white dark:data-[state=checked]:bg-white",
          isRTL 
            ? "translate-x-[16px] data-[state=checked]:translate-x-0" 
            : "translate-x-0 data-[state=checked]:translate-x-[16px]"
        )}
      >
        <Check 
          className={cn(
            "absolute inset-0 h-full w-full p-1.5 text-blue-600 opacity-0 transition-opacity",
            "data-[state=checked]:opacity-100",
          )}
          data-state={props.checked ? "checked" : "unchecked"}
        />
        <X 
          className={cn(
            "absolute inset-0 h-full w-full p-1.5 text-slate-400 opacity-100 transition-opacity",
            "data-[state=checked]:opacity-0",
          )}
          data-state={props.checked ? "checked" : "unchecked"}
        />
      </SwitchPrimitives.Thumb>
  </SwitchPrimitives.Root>
  )
})

Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
