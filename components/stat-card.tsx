import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  accentColor?: "blue" | "red";
}

export function StatCard({
  icon: Icon,
  label,
  value,
  accentColor = "blue",
}: StatCardProps) {
  const colorClasses = {
    blue: {
      iconBg: "bg-[#3b82f6]/10",
      iconColor: "text-[#3b82f6]",
      hoverBorder: "hover:border-[#3b82f6]/50",
    },
    red: {
      iconBg: "bg-[#ef4444]/10",
      iconColor: "text-[#ef4444]",
      hoverBorder: "hover:border-[#ef4444]/50",
    },
  };

  const colors = colorClasses[accentColor];

  return (
    <Card
      className={cn(
        "bg-[#1a1a1a] border-[#262626] p-6 transition-colors duration-200",
        colors.hoverBorder
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-lg",
            colors.iconBg
          )}
        >
          <Icon className={cn("h-6 w-6", colors.iconColor)} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-[#94a3b8]">{label}</p>
          <p className="mt-1 text-3xl font-bold text-[#f1f5f9]">{value}</p>
        </div>
      </div>
    </Card>
  );
}

