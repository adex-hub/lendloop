import {
  type PaginatedQueryArgs,
  type PaginatedQueryReference,
  usePaginatedQuery,
} from "convex/react";

const PAGE_SIZE = 50;

// Convex's paginated query with the names TanStack Query uses, so components
// do not have to compare status strings.
export function useInfiniteList<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
) {
  const { results, status, loadMore } = usePaginatedQuery(query, args, {
    initialNumItems: PAGE_SIZE,
  });
  return {
    items: results,
    isLoading: status === "LoadingFirstPage",
    isFetchingNextPage: status === "LoadingMore",
    hasNextPage: status === "CanLoadMore" || status === "LoadingMore",
    fetchNextPage: () => loadMore(PAGE_SIZE),
  };
}
