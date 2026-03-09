import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingCashRegister() {
  return (
    <div className="space-y-4 p-4 md:p-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-60 max-w-xl" />
    </div>
  );
}
