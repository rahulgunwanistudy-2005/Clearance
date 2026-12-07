import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { C1Scenario } from "./C1Scenario";
import { C2Scenario } from "./C2Scenario";
import { C3Scenario } from "./C3Scenario";
import { C4Scenario } from "./C4Scenario";
import { C5Scenario } from "./C5Scenario";
import { FaceScenario } from "./FaceScenario";
import { BlindScenario } from "./BlindScenario";
import { CardScenario } from "./CardScenario";
import { PerfScenario } from "./PerfScenario";
import { CardRingScenario } from "./CardRingScenario";

/** Put this on a scene object so LEAF can find the scenarios. */
@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    { id: "C1", typename: C1Scenario.getTypeName() },
    { id: "C2", typename: C2Scenario.getTypeName() },
    { id: "C3", typename: C3Scenario.getTypeName() },
    { id: "C4", typename: C4Scenario.getTypeName() },
    { id: "C5", typename: C5Scenario.getTypeName() },
    { id: "FACE", typename: FaceScenario.getTypeName() },
    { id: "BLIND", typename: BlindScenario.getTypeName() },
    { id: "CARD", typename: CardScenario.getTypeName() },
    { id: "PERF", typename: PerfScenario.getTypeName() },
    { id: "CARDRING", typename: CardRingScenario.getTypeName() },
  ];
}
