import type { AlohaSimObservation } from "@openpi/agent-domain"
import type { WireDict } from "@openpi/agent-inference"

/** Convert typed Aloha sim observation to the wire dict expected by the Python policy server. */
export const alohaSimToWire = (observation: AlohaSimObservation): WireDict => {
  const wire: WireDict = {
    state: observation.state,
    images: {
      cam_high: observation.images.cam_high,
    },
  }
  if (observation.prompt !== undefined) {
    wire["prompt"] = observation.prompt
  }
  return wire
}
