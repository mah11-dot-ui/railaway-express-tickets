import { fetchApi } from "@/lib/session"
import type { TrainSearchCriteria } from "@/lib/train-search"
import { normalizeTrain, type TrainListItem } from "@/lib/trains"

type TrainFilter = Pick<TrainSearchCriteria, "origin" | "destination">

/**
 * Loads trains from the public list endpoint. Without a filter it returns the
 * whole catalog; with one, the API matches only the station names provided.
 */
export async function loadTrains(filter?: TrainFilter): Promise<{
  trains: TrainListItem[]
  error: string | null
}> {
  try {
    const params = new URLSearchParams()
    const origin = filter?.origin.trim() ?? ""
    const destination = filter?.destination.trim() ?? ""
    if (origin) {
      params.set("origin", origin)
    }
    if (destination) {
      params.set("destination", destination)
    }
    const query = params.toString()
    const response = await fetchApi(`/api/v1/trains${query ? `?${query}` : ""}`)

    if (!response.ok) {
      return {
        trains: [],
        error: "Could not load trains from the API. Try refreshing.",
      }
    }

    const body = await response.json().catch(() => null)
    const trains: TrainListItem[] = Array.isArray(body?.data)
      ? body.data
          .map(normalizeTrain)
          .filter(
            (train: TrainListItem | null): train is TrainListItem =>
              train !== null
          )
      : []

    return { trains, error: null }
  } catch {
    return {
      trains: [],
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}
