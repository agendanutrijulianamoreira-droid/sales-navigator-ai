import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useProfile } from "@/hooks/useProfile";
import { getClinicRouteProgress } from "@/lib/clinicRoute";

type Props = { showLink?: boolean; hideWhenDone?: boolean };

export function ClinicRouteProgress({ showLink = true, hideWhenDone = false }: Props) {
  const { profile } = useProfile();
  if (!profile) return null;
  const progress = getClinicRouteProgress(profile as unknown as Record<string, unknown>);
  if (hideWhenDone && progress.done) return null;

  return (
    <Card className="border-primary/20 shadow-sm">
      <CardContent className="space-y-4 p-5 md:p-6">
        <div className="flex items-center justify-between gap-4">
          <p className="flex items-center gap-2 font-semibold text-foreground">
            <Route className="h-4 w-4 text-primary" />
            {progress.done ? "Rota do consultório concluída" : progress.percent >= 80 ? "Rota do consultório: quase lá!" : "Rota do consultório"}
          </p>
          <p className="text-sm text-muted-foreground">
            <span className="text-lg font-bold text-primary">{progress.percent}%</span> · {progress.completed} de {progress.total}
          </p>
        </div>
        <Progress value={progress.percent} aria-label="Progresso da rota do consultório" />
        {progress.next ? (
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm text-foreground">
                Próxima pergunta — <span className="text-primary">{progress.next.section}</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{progress.next.question}</p>
            </div>
            {showLink && (
              <Button asChild size="sm" className="gap-1 rounded-xl">
                <Link to="/brand-hub">Continuar a rota <ArrowRight className="h-4 w-4" /></Link>
              </Button>
            )}
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-primary" /> Suas respostas já alimentam todos os posts e artes.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
