import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingReports() {
  return (
    <div className="grid gap-4 p-4 md:p-6 lg:grid-cols-2">
      <Skeleton className="h-80" />
      <Skeleton className="h-80" />
      <Skeleton className="h-80 lg:col-span-2" />
    </div>
  );
}
