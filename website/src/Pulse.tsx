import type { EvidenceAsset } from "../contracts/data";
import ActivityClock from "./V01";
import Weekly from "./Weekly";
export default function Pulse({ bootstrap }: { bootstrap: EvidenceAsset }) {
  return (
    <>
      <ActivityClock bootstrap={bootstrap} />
      <Weekly bootstrap={bootstrap} />
    </>
  );
}
