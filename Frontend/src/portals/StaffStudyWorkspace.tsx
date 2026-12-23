import { SectorLearningTools } from "./SectorLearningTools"
import { StudyMaterials } from "./StudyMaterials"

export function StaffStudyWorkspace({ portal, announce }: { portal: "sector" | "district" | "province" | "rab"; announce: (message: string) => void }) {
  return <div className="space-y-7">
    {(portal === "district" || portal === "province") && <StudyMaterials portal={portal} announce={announce} />}
    <SectorLearningTools role={portal} announce={announce} />
  </div>
}
