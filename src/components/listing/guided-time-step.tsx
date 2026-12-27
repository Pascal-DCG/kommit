import { useState } from "react";
import { OptionButton } from "@/components/common/option-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  inMinutes,
  nextOccurrence,
  RELATIVE_TIMES,
  toInputValue,
  usualSlots,
} from "@/lib/departure-times";
import { formatDateTime, formatTime } from "@/lib/format";

interface GuidedTimeStepProps {
  onSelect: (departureAt: string, spontaneous: boolean) => void;
}

export function GuidedTimeStep({ onSelect }: GuidedTimeStepProps) {
  const [slots] = useState(usualSlots);
  const [custom, setCustom] = useState("");

  return (
    <div className="space-y-2.5">
      {RELATIVE_TIMES.map((t) => (
        <OptionButton
          key={t.minutes}
          label={t.label}
          hint={`${formatTime(inMinutes(t.minutes))} Uhr`}
          onClick={() => onSelect(inMinutes(t.minutes), true)}
        />
      ))}
      {slots.map((slot) => (
        <OptionButton
          key={slot}
          label={formatDateTime(nextOccurrence(slot))}
          hint="Deine uebliche Zeit"
          onClick={() => onSelect(nextOccurrence(slot), false)}
        />
      ))}

      <form
        className="space-y-2 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (custom) onSelect(custom, false);
        }}
      >
        <label
          htmlFor="guided-time"
          className="block text-sm text-muted-foreground"
        >
          Andere Zeit
        </label>
        <div className="flex gap-2">
          <Input
            id="guided-time"
            type="datetime-local"
            value={custom}
            min={toInputValue(new Date())}
            onChange={(e) => setCustom(e.target.value)}
            className="h-14 min-w-0 flex-1 rounded-2xl px-5 text-base"
          />
          {custom && (
            <Button
              type="submit"
              className="h-14 rounded-2xl px-5 text-base font-semibold text-foreground"
            >
              Weiter
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
