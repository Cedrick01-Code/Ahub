import { StaffStudyWorkspace } from "../../portals/StaffStudyWorkspace"
import { RabLearningReview } from "../../portals/RabLearningReview"
import { useAnnounce } from "../../lib/announce"

type Portal = "sector" | "district" | "province" | "rab"

export function StaffLearningPage({ portal }: { portal: Portal }) {
  const announce = useAnnounce()
  if (portal === "rab") return <RabLearningReview announce={announce} />
  return <StaffStudyWorkspace portal={portal} announce={announce} />
}
