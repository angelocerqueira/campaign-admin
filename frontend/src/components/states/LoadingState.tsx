import { Skeleton } from '@/components/ui/skeleton';

export const TableLoadingState = () => (
  <div className="space-y-2 rounded-lg border bg-background p-4">
    {Array.from({ length: 7 }).map((_, i) => (
      <div key={i} className="flex items-center gap-4">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-5 w-16 rounded-md" />
        <Skeleton className="ml-auto h-4 w-24" />
      </div>
    ))}
  </div>
);
