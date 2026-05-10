// Singleton accessor for the active ReconstructionEngine.
//
// All UI code goes through `getEngine()` — never instantiate an engine
// directly. This is the single point where we'd switch to the server-side
// implementation once it exists:
//
//   const engine: ReconstructionEngine = process.env.NEXT_PUBLIC_API_URL
//     ? new ServerSideReconstructionEngine({ apiUrl: process.env.NEXT_PUBLIC_API_URL })
//     : new ClientSideReconstructionEngine();

import { ClientSideReconstructionEngine } from "./client-side";
import type { ReconstructionEngine } from "./types";

let _engine: ReconstructionEngine | null = null;

export function getEngine(): ReconstructionEngine {
  if (_engine) return _engine;
  _engine = new ClientSideReconstructionEngine();
  return _engine;
}
