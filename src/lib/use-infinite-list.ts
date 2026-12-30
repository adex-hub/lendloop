import {
  type PaginatedQueryArgs,
  type PaginatedQueryReference,
  usePaginatedQuery,
} from "convex/react";

// Convex's paginated query with the names TanStack Query uses, so components
// do not have to compare status strings.
export function useInfiniteList<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
  pageSize = 50,
) {
  const { results, status, loadMore } = usePaginatedQuery(query, args, {
    initialNumItems: pageSize,
  });
  return {
    items: results,
    isLoading: status === "LoadingFirstPage",
    isFetchingNextPage: status === "LoadingMore",
    hasNextPage: status === "CanLoadMore" || status === "LoadingMore",
    fetchNextPage: () => loadMore(pageSize),
  };
}
