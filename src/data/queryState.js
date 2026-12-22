/** A query gated on the profile is loading until the profile has settled too. */
export const dependentLoading = (profileQuery, query) => Boolean(profileQuery.isPending || query.isLoading)

/**
 * Why a query that still has no data is stuck: 'offline' (waiting for a connection, or failed),
 * 'trying' (failed before, asking again), or null (nothing wrong).
 */
export function troubleOf({ data, isError, fetchStatus, errorUpdateCount }) {
  if (data !== undefined) return null
  if (fetchStatus === 'paused' || (isError && fetchStatus !== 'fetching')) return 'offline'
  return errorUpdateCount > 0 ? 'trying' : null
}
