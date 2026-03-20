import { useLocation } from "wouter";
import { cn, Card, Button, FadeIn } from "@/components/ui";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-4">
      <FadeIn>
        <Card className="w-full max-w-md p-8 text-center">
          <div className="text-6xl mb-4">🎭</div>
          <h1 className="text-2xl font-bold font-display mb-2">Puslapis nerastas</h1>
          <p className="text-muted-foreground mb-6">
            Atsiprašome, toks puslapis neegzistuoja.
          </p>
          <Button onClick={() => setLocation("/")} className="px-8">
            Grįžti į pradžią
          </Button>
        </Card>
      </FadeIn>
    </div>
  );
}
