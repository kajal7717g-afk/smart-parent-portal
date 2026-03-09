import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: "primary" | "secondary" | "accent" | "success" | "warning";
  className?: string;
  delay?: number;
}

const variantStyles = {
  primary: {
    gradient: "bg-gradient-primary",
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    border: "border-t-primary",
  },
  secondary: {
    gradient: "bg-gradient-secondary",
    iconBg: "bg-secondary/10",
    iconColor: "text-secondary",
    border: "border-t-secondary",
  },
  accent: {
    gradient: "bg-gradient-accent",
    iconBg: "bg-accent/10",
    iconColor: "text-accent",
    border: "border-t-accent",
  },
  success: {
    gradient: "bg-gradient-success",
    iconBg: "bg-success/10",
    iconColor: "text-success",
    border: "border-t-success",
  },
  warning: {
    gradient: "bg-gradient-warning",
    iconBg: "bg-warning/10",
    iconColor: "text-warning",
    border: "border-t-warning",
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = "primary",
  className,
  delay = 0,
}: StatCardProps) {
  const styles = variantStyles[variant];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={cn(
        "relative overflow-hidden rounded-2xl bg-card p-5 shadow-card border-t-4",
        styles.border,
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold font-display tracking-tight">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", styles.iconBg)}>
          <Icon className={cn("w-6 h-6", styles.iconColor)} />
        </div>
      </div>
      {/* Decorative gradient blob */}
      <div
        className={cn(
          "absolute -bottom-8 -right-8 w-24 h-24 rounded-full opacity-20 blur-2xl",
          styles.gradient
        )}
      />
    </motion.div>
  );
}
