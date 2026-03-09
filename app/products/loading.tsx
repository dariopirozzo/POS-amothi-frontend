import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingProducts() {
  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex justify-end">
        <Skeleton className="h-10 w-28" />
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}
