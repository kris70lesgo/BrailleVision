import { cn } from "@/lib/utils";

type AlertProps = {
  title: string;
  children: React.ReactNode;
  tone?: "error" | "info";
  className?: string;
};

export function Alert({ title, children, tone = "info", className }: AlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md border-2 p-4 text-base",
        tone === "error"
          ? "border-destructive bg-red-50 text-destructive"
          : "border-primary bg-emerald-50 text-primary",
        className
      )}
    >
      <p className="font-bold">{title}</p>
      <div className="mt-1 text-sm leading-6">{children}</div>
    </div>
  );
}
