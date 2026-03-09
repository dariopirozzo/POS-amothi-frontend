import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingPos() {
  return (
    <div className="grid gap-4 p-4 md:grid-cols-2 md:p-6">
      <Skeleton className="h-[620px]" />
      <Skeleton className="h-[620px]" />
    </div>
  );
}
