import { useEffect, useRef, useState } from "react";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enableDemoMode } from "@/lib/demo";
import { isPasskeyAvailable } from "@/lib/passkey";
import { normalizePhoneDE, isValidPhoneDE } from "@/lib/phone";

interface LoginFormProps {
  onSendOtp: (phone: string) => Promise<{ request_id: string }>;
  onVerifyOtp: (phone: string, code: string, requestId: string) => Promise<void>;
  onPasskeyLogin: () => Promise<void>;
}

const RESEND_SECONDS = 60;

type Step = "phone" | "otp";

export function LoginForm({
  onSendOtp,
  onVerifyOtp,
  onPasskeyLogin,
}: LoginFormProps) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("+49 ");
  const [code, setCode] = useState("");
  const [requestId, setRequestId] = useState("");
  const [loading, setLoading] = useState(false);
  const [passkeyPending, setPasskeyPending] = useState(false);
  const [error, setError] = useState("");
  // Nach dem Senden kurz sperren, damit nicht versehentlich mehrere Codes kommen
  const [sentTo, setSentTo] = useState("");
  const [waitSeconds, setWaitSeconds] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (waitSeconds <= 0) return;
    const timer = setTimeout(() => setWaitSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [waitSeconds]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cleanPhone = normalizePhoneDE(phone);
      if (!isValidPhoneDE(cleanPhone)) {
        setError("Bitte gib eine gueltige Handynummer ein, z.B. +49 151 12345678");
        setLoading(false);
        return;
      }
      // Gleiche Nummer, Code ist schon unterwegs: nur wieder zur Eingabe
      if (cleanPhone === sentTo && waitSeconds > 0) {
        setStep("otp");
        return;
      }
      const result = await onSendOtp(cleanPhone);
      setRequestId(result.request_id);
      setSentTo(cleanPhone);
      setWaitSeconds(RESEND_SECONDS);
      setCode("");
      setStep("otp");
      setTimeout(() => otpRef.current?.focus(), 100);
    } catch (err) {
      setError((err as Error).message || "Code konnte nicht gesendet werden.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setError("");
    setLoading(true);
    setPasskeyPending(true);
    try {
      await onPasskeyLogin();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
      setPasskeyPending(false);
    }
  };

  const handleDemo = () => {
    enableDemoMode();
    window.location.reload();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cleanPhone = normalizePhoneDE(phone);
      await onVerifyOtp(cleanPhone, code, requestId);
    } catch (err) {
      setError((err as Error).message || "Hm, der Code passt nicht. Nochmal?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <img
          src="/kommit_wordmark.svg"
          alt="Kommit"
          className="mx-auto h-12"
        />
        <p className="text-lg text-muted-foreground">
          Hey — schoen, dass du da bist.
        </p>
      </div>

      {step === "phone" && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Wie lautet deine Nummer?</Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+49 151 12345678"
              autoComplete="tel"
              required
            />
            <div className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              Format: <span className="font-medium text-foreground">+49 151 12345678</span> —
              also mit Laendervorwahl, aber <span className="font-medium text-foreground">ohne die 0</span>{" "}
              nach der +49 (nicht +49&nbsp;0151…).
            </div>
            <p className="text-xs text-muted-foreground">
              Wir schicken dir den Code via Telegram.
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading && !passkeyPending ? "Wird gesendet..." : "Code anfordern"}
          </Button>
          {isPasskeyAvailable() && (
            <>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                oder
                <span className="h-px flex-1 bg-border" />
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={loading}
                onClick={handlePasskeyLogin}
              >
                <Fingerprint aria-hidden />
                {passkeyPending ? "Einen Moment..." : "Mit Passkey anmelden"}
              </Button>
            </>
          )}
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="otp">Code eingeben</Label>
            <Input
              ref={otpRef}
              id="otp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              autoComplete="one-time-code"
              required
            />
            <p className="text-xs text-muted-foreground">
              Check deine Telegram-Nachrichten.
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button
            type="submit"
            className="w-full"
            disabled={loading || code.length !== 6}
          >
            {loading ? "Wird geprueft..." : "Bestaetigen"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={loading || waitSeconds > 0}
            onClick={() => handleSendOtp()}
          >
            {waitSeconds > 0
              ? `Code erneut senden (${waitSeconds} s)`
              : "Code erneut senden"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => {
              setStep("phone");
              setCode("");
              setError("");
            }}
          >
            Andere Nummer verwenden
          </Button>
        </form>
      )}

      <div className="space-y-2 border-t pt-4 text-center">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleDemo}
        >
          Ohne Login ausprobieren →
        </Button>
        <p className="text-xs text-muted-foreground">
          Zum Reinschnuppern — ganz ohne Telefonnummer.
        </p>
      </div>
    </div>
  );
}
