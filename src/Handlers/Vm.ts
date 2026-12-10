import { envNum } from "../Utils/Utils.js";

const BASE_URL = String(process.env["VM_API"]);

type VmTarget = { apiKey: string; machineId: string };
type VmOutcome = {
  machineId: string;
  action: string;
  status: number;
  result: unknown;
};

const getTargets = (): VmTarget[] => {
  const pairs: [string, string][] = [
    ["VM_APIKEY_2", "VM_ID_2"],
    ["VM_APIKEY", "VM_ID"],
  ];
  const list: VmTarget[] = [];
  for (const [k, i] of pairs) {
    const apiKey = process.env[k];
    const machineId = process.env[i];
    if (apiKey && machineId) list.push({ apiKey, machineId });
  }
  return list;
};

async function callMachine(
  apiKey: string,
  machineId: string,
  action: "wake" | "resume",
): Promise<VmOutcome> {
  const res = await fetch(`${BASE_URL}/${machineId}/${action}`, {
    method: "POST",
    headers: {
      "X-API-Key": apiKey,
      "Idempotency-Key": crypto.randomUUID(),
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(15_000),
  });

  const text = (await res.text()).trim();
  let result: unknown;
  try {
    result = JSON.parse(text);
  } catch {
    result = text;
  }
  return { machineId, action, status: res.status, result };
}

async function safeCall(
  apiKey: string,
  machineId: string,
  action: "wake" | "resume",
): Promise<VmOutcome> {
  try {
    return await callMachine(apiKey, machineId, action);
  } catch (err) {
    return { machineId, action, status: 500, result: String(err) };
  }
}

export async function wakeAllVms(): Promise<VmOutcome[]> {
  const outcomes: VmOutcome[] = [];

  for (const t of getTargets()) {
    let outcome = await safeCall(t.apiKey, t.machineId, "wake");
    if (outcome.status === 409) {
      outcome = await safeCall(t.apiKey, t.machineId, "resume");
    }
    outcomes.push(outcome);

    if (outcome.status !== 409) break;
  }

  return outcomes;
}

const WAKE_COOLDOWN_MS = 5 * 60_000;
let consecutiveFailures = 0;
let lastWakeAt = 0;
let waking = false;

export const onOllamaSuccess = () => {
  consecutiveFailures = 0;
};

export const onOllamaFailure = () => {
  consecutiveFailures++;
  const threshold = Math.max(1, envNum("VM_WAKE_THRESHOLD", 3));
  if (consecutiveFailures < threshold) return;
  if (waking || Date.now() - lastWakeAt < WAKE_COOLDOWN_MS) return;

  waking = true;
  lastWakeAt = Date.now();
  consecutiveFailures = 0;
  console.warn(
    `[VM] Ollama gagal ${threshold}x berturut-turut, wake/resume VM`,
  );

  wakeAllVms()
    .then((o) => console.log("[VM] hasil wake:\n" + JSON.stringify(o, null, 2)))
    .catch((err) => console.warn(`[VM] wake gagal: ${String(err)}`))
    .finally(() => {
      waking = false;
    });
};
