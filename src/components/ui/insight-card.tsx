import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Sparkles, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2 } from "lucide-react";
import { getRiskLevelColor } from "@/lib/aiService";

interface InsightCardProps {
  insight: string;
  recommendation: string;
  riskLevel: "low" | "medium" | "high";
  subject?: string | null;
  predictedScore?: number | null;
  confidence?: number;
  className?: string;
  delay?: number;
}

export function InsightCard({
  insight,
  recommendation,
  riskLevel,
  subject,
  predictedScore,
  confidence,
  className,
  delay = 0,
}: InsightCardProps) {
  const RiskIcon = riskLevel === "low" ? CheckCircle2 : riskLevel === "medium" ? AlertTriangle : TrendingDown;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
      className={cn(
        "insight-card relative overflow-hidden",
        className
      )}
    >
      {/* AI Badge */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/10">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span className="text-xs font-medium text-accent">AI Insight</span>
        </div>
        {subject && (
          <span className="text-xs font-medium text-muted-foreground px-2 py-1 rounded-full bg-muted">
            {subject}
          </span>
        )}
      </div>

      {/* Insight content */}
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className={cn(
            "p-2 rounded-lg border",
            getRiskLevelColor(riskLevel)
          )}>
            <RiskIcon className="w-4 h-4" />
          </div>
          <div className="flex-1 space-y-1">
            <p className="font-medium text-foreground">{insight}</p>
            <p className="text-sm text-muted-foreground">{recommendation}</p>
          </div>
        </div>

        {/* Score and confidence */}
        {(predictedScore || confidence) && (
          <div className="flex items-center gap-4 pt-2 border-t border-border/50">
            {predictedScore && (
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span className="text-sm">
                  Predicted: <span className="font-semibold">{predictedScore}%</span>
                </span>
              </div>
            )}
            {confidence && (
              <div className="text-xs text-muted-foreground">
                Confidence: {Math.round(confidence * 100)}%
              </div>
            )}
          </div>
        )}
      </div>

      {/* Gradient overlay */}
      <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-accent/5 blur-2xl" />
    </motion.div>
  );
}
