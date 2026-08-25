// lib/domain/state.ts
// The mutable demo-state contract: schema, commands, and the pure command
// executor. State persists ONLY mutable facts and workflow records; it NEVER
// persists computed readiness/eligibility, which are re-derived on every call
// from readiness.ts / matching.ts. Safe for server and client import — no
// `fs`, no `server-only`, no environment variables, no `Date.now()`.

import { deriveReadiness, getEffectiveShift } from "./readiness"
import { evaluateOperatorEligibility } from "./matching"
import type {
  AcknowledgementId,
  AvailabilityWindowId,
  ChecklistItemId,
  CoverageRequestId,
  CoverageRequestStatus,
  DecisionEventId,
  DecisionEventType,
  DispatchPacketId,
  DispatchPacketStatus,
  IsoDateTime,
  MachineCapabilityEvidenceId,
  MachineId,
  OperatorId,
  QualificationEvidenceId,
  QualificationRequirementId,
  Scenario,
  ShiftId,
  SiteId,
  SitePersonId,
  StopWorkRuleId,
  TrainingCompletionId,
  TrainingModuleId,
} from "./types"

export const DEMO_SCHEMA_VERSION = 1 as const
export const DEMO_STORAGE_KEY = "teleop-connect:demo:v1" as const

export type ShiftOverride = {
  handoffOwnerId: SitePersonId
  revision: number
  changedAt: IsoDateTime
}

export type CoverageRequest = {
  id: CoverageRequestId
  shiftId: ShiftId
  status: CoverageRequestStatus
  revision: number
  createdAt: IsoDateTime
  selectedOperatorId: OperatorId | null
  selectedAt: IsoDateTime | null
  packetId: DispatchPacketId | null
}

export type PacketEvidenceRef = {
  requirementId: QualificationRequirementId
  evidenceId: QualificationEvidenceId
  evidenceRevision: number
}

export type PacketTrainingRef = {
  moduleId: TrainingModuleId
  moduleRevision: number
  completionId: TrainingCompletionId
  completionRevision: number
}

export type PacketSnapshot = {
  scenarioAsOf: Scenario["scenarioAsOf"]
  rulesVersion: Scenario["rulesVersion"]
  stateRevision: number
  shiftId: ShiftId
  shiftRevision: number
  shiftOverrideRevision: number | null
  siteId: SiteId
  siteRevision: number
  machineId: MachineId
  machineRevision: number
  machineCapabilityEvidenceId: MachineCapabilityEvidenceId
  machineCapabilityEvidenceRevision: number
  startsAt: IsoDateTime
  endsAt: IsoDateTime
  timeZone: "America/Los_Angeles"
  taskCode: "trench_excavation" | "stockpile_rehandle"
  readinessStatus: "ready_for_request"
  readinessFindingCodes: []
  handoffOwnerId: SitePersonId
  escalationContactId: SitePersonId
  operatorId: OperatorId
  operatorRevision: number
  evidenceRefs: PacketEvidenceRef[]
  trainingRefs: PacketTrainingRef[]
  availabilityWindowIds: AvailabilityWindowId[]
  checklistItemIds: ChecklistItemId[]
  stopWorkRuleIds: StopWorkRuleId[]
}

export type DispatchPacket = {
  id: DispatchPacketId
  shiftId: ShiftId
  coverageRequestId: CoverageRequestId
  status: DispatchPacketStatus
  revision: number
  preparedAt: IsoDateTime
  snapshot: PacketSnapshot
  supersededAt: IsoDateTime | null
  supersededByStateRevision: number | null
  supersededReason: "handoff_owner_changed" | "selected_operator_changed" | null
}

export type Acknowledgement = {
  id: AcknowledgementId
  packetId: DispatchPacketId
  shiftId: ShiftId
  role: "coordinator"
  actorLabel: "Riley Chen · sample coverage coordinator"
  acknowledgedAt: IsoDateTime
  stateRevision: number
}

export type DecisionEvent = {
  id: DecisionEventId
  shiftId: ShiftId
  type: DecisionEventType
  actorLabel: "Riley Chen · sample coverage coordinator"
  summary: string
  recordedAt: IsoDateTime
  stateRevision: number
}

export type DemoState = {
  schemaVersion: typeof DEMO_SCHEMA_VERSION
  revision: number
  shiftOverrides: Partial<Record<ShiftId, ShiftOverride>>
  coverageRequests: Partial<Record<ShiftId, CoverageRequest>>
  dispatchPackets: Partial<Record<ShiftId, DispatchPacket>>
  acknowledgements: Acknowledgement[]
  decisionEvents: DecisionEvent[]
}

export type DemoCommand =
  | { type: "assign_handoff_owner"; shiftId: ShiftId; ownerId: SitePersonId }
  | { type: "create_coverage_request"; shiftId: ShiftId }
  | { type: "select_operator"; shiftId: ShiftId; operatorId: OperatorId }
  | { type: "prepare_packet"; shiftId: ShiftId }
  | { type: "acknowledge_packet"; shiftId: ShiftId; role: "coordinator" }
  | { type: "reset_demo" }

export type CommandErrorCode =
  | "SHIFT_NOT_FOUND"
  | "SHIFT_NOT_PLANNED"
  | "HANDOFF_OWNER_NOT_FOUND"
  | "HANDOFF_OWNER_WRONG_SITE"
  | "NO_CHANGE"
  | "READINESS_BLOCKED"
  | "COVERAGE_REQUEST_ALREADY_EXISTS"
  | "COVERAGE_REQUEST_NOT_FOUND"
  | "OPERATOR_NOT_FOUND"
  | "OPERATOR_INELIGIBLE"
  | "OPERATOR_ALREADY_SELECTED"
  | "OPERATOR_NOT_SELECTED"
  | "PACKET_ALREADY_CURRENT"
  | "PACKET_NOT_FOUND"
  | "PACKET_SUPERSEDED"
  | "ACKNOWLEDGEMENT_ALREADY_RECORDED"

export type CommandResult =
  | { ok: true; state: DemoState }
  | {
      ok: false
      state: DemoState
      code: CommandErrorCode
      message: string
    }

export const COMMAND_ERROR_MESSAGES: Record<CommandErrorCode, string> = {
  SHIFT_NOT_FOUND: "That sample shift does not exist.",
  SHIFT_NOT_PLANNED: "This sample shift is not open for coverage review.",
  HANDOFF_OWNER_NOT_FOUND: "That sample site person does not exist.",
  HANDOFF_OWNER_WRONG_SITE: "The handoff owner must belong to the shift site.",
  NO_CHANGE: "That value is already current.",
  READINESS_BLOCKED: "Resolve all blocking readiness findings before continuing.",
  COVERAGE_REQUEST_ALREADY_EXISTS:
    "A sample coverage request already exists for this shift.",
  COVERAGE_REQUEST_NOT_FOUND: "Create a sample coverage request first.",
  OPERATOR_NOT_FOUND: "That sample operator does not exist.",
  OPERATOR_INELIGIBLE:
    "The selected operator does not meet this shift's current evidence and availability rules.",
  OPERATOR_ALREADY_SELECTED: "That operator is already selected.",
  OPERATOR_NOT_SELECTED: "Select an eligible operator first.",
  PACKET_ALREADY_CURRENT: "The current review packet already reflects these inputs.",
  PACKET_NOT_FOUND: "Prepare a review packet first.",
  PACKET_SUPERSEDED:
    "This packet is superseded. Prepare a new packet before acknowledging it.",
  ACKNOWLEDGEMENT_ALREADY_RECORDED:
    "The coordinator acknowledgement is already recorded for this packet.",
}

export const initialDemoState: DemoState = {
  schemaVersion: DEMO_SCHEMA_VERSION,
  revision: 0,
  shiftOverrides: {},
  coverageRequests: {},
  dispatchPackets: {},
  acknowledgements: [],
  decisionEvents: [],
}

const ACTOR_LABEL = "Riley Chen · sample coverage coordinator" as const

function sampleTimestamp(scenario: Scenario, revision: number): IsoDateTime {
  return new Date(Date.parse(scenario.scenarioAsOf) + revision * 1000).toISOString()
}

function fail(state: DemoState, code: CommandErrorCode): CommandResult {
  return { ok: false, state, code, message: COMMAND_ERROR_MESSAGES[code] }
}

function isSameSnapshotInputs(a: PacketSnapshot, b: PacketSnapshot): boolean {
  return (
    a.scenarioAsOf === b.scenarioAsOf &&
    a.rulesVersion === b.rulesVersion &&
    a.shiftId === b.shiftId &&
    a.shiftRevision === b.shiftRevision &&
    a.shiftOverrideRevision === b.shiftOverrideRevision &&
    a.siteId === b.siteId &&
    a.siteRevision === b.siteRevision &&
    a.machineId === b.machineId &&
    a.machineRevision === b.machineRevision &&
    a.machineCapabilityEvidenceId === b.machineCapabilityEvidenceId &&
    a.machineCapabilityEvidenceRevision === b.machineCapabilityEvidenceRevision &&
    a.startsAt === b.startsAt &&
    a.endsAt === b.endsAt &&
    a.timeZone === b.timeZone &&
    a.taskCode === b.taskCode &&
    a.readinessStatus === b.readinessStatus &&
    a.handoffOwnerId === b.handoffOwnerId &&
    a.escalationContactId === b.escalationContactId &&
    a.operatorId === b.operatorId &&
    a.operatorRevision === b.operatorRevision &&
    JSON.stringify(a.evidenceRefs) === JSON.stringify(b.evidenceRefs) &&
    JSON.stringify(a.trainingRefs) === JSON.stringify(b.trainingRefs) &&
    JSON.stringify(a.availabilityWindowIds) === JSON.stringify(b.availabilityWindowIds) &&
    JSON.stringify(a.checklistItemIds) === JSON.stringify(b.checklistItemIds) &&
    JSON.stringify(a.stopWorkRuleIds) === JSON.stringify(b.stopWorkRuleIds)
  )
}

/**
 * Supersedes any current (non-superseded) dispatch packet for a shift.
 * Returns the updated dispatchPackets map and coverageRequests map fragments,
 * plus the supersede event, if a packet actually needed superseding.
 */
function supersedeCurrentPacket(
  state: DemoState,
  shiftId: ShiftId,
  newRevision: number,
  timestamp: IsoDateTime,
  reason: "handoff_owner_changed" | "selected_operator_changed",
): {
  dispatchPacket: DispatchPacket | null
  supersededPacketId: DispatchPacketId | null
} {
  const currentPacket = state.dispatchPackets[shiftId]
  if (!currentPacket || currentPacket.status === "superseded") {
    return { dispatchPacket: currentPacket ?? null, supersededPacketId: null }
  }

  const supersededPacket: DispatchPacket = {
    ...currentPacket,
    status: "superseded",
    revision: newRevision,
    supersededAt: timestamp,
    supersededByStateRevision: newRevision,
    supersededReason: reason,
  }

  return { dispatchPacket: supersededPacket, supersededPacketId: currentPacket.id }
}

function makeEvent(
  scenario: Scenario,
  shiftId: ShiftId,
  type: DecisionEventType,
  summary: string,
  stateRevision: number,
): DecisionEvent {
  return {
    id: `event_r${stateRevision}_${type}` as DecisionEventId,
    shiftId,
    type,
    actorLabel: ACTOR_LABEL,
    summary,
    recordedAt: sampleTimestamp(scenario, stateRevision),
    stateRevision,
  }
}

export function executeDemoCommand(
  scenario: Scenario,
  state: DemoState,
  command: DemoCommand,
): CommandResult {
  switch (command.type) {
    case "reset_demo": {
      return { ok: true, state: initialDemoState }
    }

    case "assign_handoff_owner": {
      const { shiftId, ownerId } = command
      const shift = scenario.shifts.find((s) => s.id === shiftId)
      if (!shift) return fail(state, "SHIFT_NOT_FOUND")
      if (shift.lifecycle !== "planned") return fail(state, "SHIFT_NOT_PLANNED")

      const owner = scenario.sitePeople.find((p) => p.id === ownerId)
      if (!owner) return fail(state, "HANDOFF_OWNER_NOT_FOUND")
      if (owner.siteId !== shift.siteId) return fail(state, "HANDOFF_OWNER_WRONG_SITE")

      const override = state.shiftOverrides[shiftId]
      const currentOwnerId = override ? override.handoffOwnerId : shift.handoffOwnerId
      if (currentOwnerId === ownerId) return fail(state, "NO_CHANGE")

      const newRevision = state.revision + 1
      const timestamp = sampleTimestamp(scenario, newRevision)

      const newOverride: ShiftOverride = {
        handoffOwnerId: ownerId,
        revision: newRevision,
        changedAt: timestamp,
      }

      const events: DecisionEvent[] = [
        makeEvent(
          scenario,
          shiftId,
          "handoff_owner_assigned",
          "Assigned Maya Ortiz as the on-site handoff owner.",
          newRevision,
        ),
      ]

      const { dispatchPacket, supersededPacketId } = supersedeCurrentPacket(
        state,
        shiftId,
        newRevision,
        timestamp,
        "handoff_owner_changed",
      )

      let coverageRequests = state.coverageRequests
      if (supersededPacketId) {
        const existingRequest = state.coverageRequests[shiftId]
        if (existingRequest) {
          coverageRequests = {
            ...state.coverageRequests,
            [shiftId]: {
              ...existingRequest,
              status: "operator_selected",
              packetId: null,
              revision: newRevision,
            },
          }
        }
        events.push(
          makeEvent(
            scenario,
            shiftId,
            "packet_superseded",
            `Superseded ${supersededPacketId} after the handoff owner changed.`,
            newRevision,
          ),
        )
      }

      const dispatchPackets = dispatchPacket
        ? { ...state.dispatchPackets, [shiftId]: dispatchPacket }
        : state.dispatchPackets

      const newState: DemoState = {
        ...state,
        revision: newRevision,
        shiftOverrides: { ...state.shiftOverrides, [shiftId]: newOverride },
        coverageRequests,
        dispatchPackets,
        decisionEvents: [...state.decisionEvents, ...events],
      }
      return { ok: true, state: newState }
    }

    case "create_coverage_request": {
      const { shiftId } = command
      const shift = scenario.shifts.find((s) => s.id === shiftId)
      if (!shift) return fail(state, "SHIFT_NOT_FOUND")
      if (shift.lifecycle !== "planned") return fail(state, "SHIFT_NOT_PLANNED")
      if (state.coverageRequests[shiftId]) {
        return fail(state, "COVERAGE_REQUEST_ALREADY_EXISTS")
      }

      const readiness = deriveReadiness(scenario, state, shiftId)
      if (readiness.status !== "ready_for_request") {
        return fail(state, "READINESS_BLOCKED")
      }

      const newRevision = state.revision + 1
      const timestamp = sampleTimestamp(scenario, newRevision)
      const requestId = `request_${shiftId}_r${newRevision}` as CoverageRequestId

      const newRequest: CoverageRequest = {
        id: requestId,
        shiftId,
        status: "created",
        revision: newRevision,
        createdAt: timestamp,
        selectedOperatorId: null,
        selectedAt: null,
        packetId: null,
      }

      const event = makeEvent(
        scenario,
        shiftId,
        "coverage_request_created",
        "Created a browser-local sample coverage request.",
        newRevision,
      )

      const newState: DemoState = {
        ...state,
        revision: newRevision,
        coverageRequests: { ...state.coverageRequests, [shiftId]: newRequest },
        decisionEvents: [...state.decisionEvents, event],
      }
      return { ok: true, state: newState }
    }

    case "select_operator": {
      const { shiftId, operatorId } = command
      const shift = scenario.shifts.find((s) => s.id === shiftId)
      if (!shift) return fail(state, "SHIFT_NOT_FOUND")

      const operator = scenario.operators.find((o) => o.id === operatorId)
      if (!operator) return fail(state, "OPERATOR_NOT_FOUND")

      const request = state.coverageRequests[shiftId]
      if (!request) return fail(state, "COVERAGE_REQUEST_NOT_FOUND")
      if (request.selectedOperatorId === operatorId) {
        return fail(state, "OPERATOR_ALREADY_SELECTED")
      }

      const decision = evaluateOperatorEligibility(scenario, shiftId, operatorId)
      if (!decision.eligible) return fail(state, "OPERATOR_INELIGIBLE")

      const newRevision = state.revision + 1
      const timestamp = sampleTimestamp(scenario, newRevision)

      const events: DecisionEvent[] = [
        makeEvent(
          scenario,
          shiftId,
          "operator_selected",
          `Selected ${operator.name} for packet preparation.`,
          newRevision,
        ),
      ]

      const { dispatchPacket, supersededPacketId } = supersedeCurrentPacket(
        state,
        shiftId,
        newRevision,
        timestamp,
        "selected_operator_changed",
      )
      if (supersededPacketId) {
        events.push(
          makeEvent(
            scenario,
            shiftId,
            "packet_superseded",
            `Superseded ${supersededPacketId} after the selected operator changed.`,
            newRevision,
          ),
        )
      }

      const dispatchPackets = dispatchPacket
        ? { ...state.dispatchPackets, [shiftId]: dispatchPacket }
        : state.dispatchPackets

      const updatedRequest: CoverageRequest = {
        ...request,
        selectedOperatorId: operatorId,
        selectedAt: timestamp,
        status: "operator_selected",
        packetId: null,
        revision: newRevision,
      }

      const newState: DemoState = {
        ...state,
        revision: newRevision,
        coverageRequests: { ...state.coverageRequests, [shiftId]: updatedRequest },
        dispatchPackets,
        decisionEvents: [...state.decisionEvents, ...events],
      }
      return { ok: true, state: newState }
    }

    case "prepare_packet": {
      const { shiftId } = command
      const shift = scenario.shifts.find((s) => s.id === shiftId)
      if (!shift) return fail(state, "SHIFT_NOT_FOUND")

      const request = state.coverageRequests[shiftId]
      if (!request) return fail(state, "COVERAGE_REQUEST_NOT_FOUND")
      if (!request.selectedOperatorId) return fail(state, "OPERATOR_NOT_SELECTED")

      // Never trust persisted status: recompute readiness and eligibility now.
      const readiness = deriveReadiness(scenario, state, shiftId)
      if (readiness.status !== "ready_for_request") {
        return fail(state, "READINESS_BLOCKED")
      }
      const decision = evaluateOperatorEligibility(
        scenario,
        shiftId,
        request.selectedOperatorId,
      )
      if (!decision.eligible) return fail(state, "OPERATOR_INELIGIBLE")

      const effectiveShift = getEffectiveShift(scenario, state, shiftId)
      const site = scenario.sites.find((s) => s.id === effectiveShift.siteId)
      const machine = scenario.machines.find((m) => m.id === effectiveShift.machineId)
      const operator = scenario.operators.find((o) => o.id === request.selectedOperatorId)
      if (!site || !machine || !operator) {
        return fail(state, "READINESS_BLOCKED")
      }
      const capability = scenario.machineCapabilityEvidence.find(
        (e) => e.id === machine.capabilityEvidenceId,
      )
      if (!capability) return fail(state, "READINESS_BLOCKED")

      const evidenceRefs: PacketEvidenceRef[] = []
      const trainingRefs: PacketTrainingRef[] = []
      const availabilityWindowIds: AvailabilityWindowId[] = []

      for (const reason of decision.reasons) {
        if (reason.requirementId && reason.evidenceId) {
          const evidence = scenario.qualificationEvidence.find(
            (e) => e.id === reason.evidenceId,
          )
          if (evidence) {
            evidenceRefs.push({
              requirementId: reason.requirementId,
              evidenceId: evidence.id,
              evidenceRevision: evidence.revision,
            })
          }
        }
        if (reason.trainingModuleId && reason.trainingCompletionId) {
          const trainingModule = scenario.trainingModules.find(
            (m) => m.id === reason.trainingModuleId,
          )
          const completion = scenario.trainingCompletions.find(
            (c) => c.id === reason.trainingCompletionId,
          )
          if (trainingModule && completion) {
            trainingRefs.push({
              moduleId: trainingModule.id,
              moduleRevision: trainingModule.revision,
              completionId: completion.id,
              completionRevision: completion.revision,
            })
          }
        }
        if (reason.availabilityWindowId) {
          availabilityWindowIds.push(reason.availabilityWindowId)
        }
      }

      const newRevision = state.revision + 1
      const timestamp = sampleTimestamp(scenario, newRevision)

      const newSnapshot: PacketSnapshot = {
        scenarioAsOf: scenario.scenarioAsOf,
        rulesVersion: scenario.rulesVersion,
        stateRevision: newRevision,
        shiftId: effectiveShift.id,
        shiftRevision: effectiveShift.revision,
        shiftOverrideRevision: effectiveShift.shiftOverrideRevision,
        siteId: site.id,
        siteRevision: site.revision,
        machineId: machine.id,
        machineRevision: machine.revision,
        machineCapabilityEvidenceId: capability.id,
        machineCapabilityEvidenceRevision: capability.revision,
        startsAt: effectiveShift.startsAt,
        endsAt: effectiveShift.endsAt,
        timeZone: effectiveShift.timeZone,
        taskCode: effectiveShift.taskCode,
        readinessStatus: "ready_for_request",
        readinessFindingCodes: [],
        handoffOwnerId: effectiveShift.effectiveHandoffOwnerId as SitePersonId,
        escalationContactId: effectiveShift.escalationContactId,
        operatorId: operator.id,
        operatorRevision: operator.revision,
        evidenceRefs,
        trainingRefs,
        availabilityWindowIds,
        checklistItemIds: effectiveShift.checklistItemIds,
        stopWorkRuleIds: effectiveShift.stopWorkRuleIds,
      }

      const existingPacket = state.dispatchPackets[shiftId] ?? null
      if (
        existingPacket &&
        existingPacket.status !== "superseded" &&
        isSameSnapshotInputs(existingPacket.snapshot, newSnapshot)
      ) {
        return fail(state, "PACKET_ALREADY_CURRENT")
      }

      const packetId = `packet_${shiftId}_r${newRevision}` as DispatchPacketId
      const newPacket: DispatchPacket = {
        id: packetId,
        shiftId,
        coverageRequestId: request.id,
        status: "ready_for_review",
        revision: newRevision,
        preparedAt: timestamp,
        snapshot: newSnapshot,
        supersededAt: null,
        supersededByStateRevision: null,
        supersededReason: null,
      }

      // Preparing after supersession replaces the map entry and removes any
      // acknowledgements for the old packet so none reference a vanished packet.
      const acknowledgements = existingPacket
        ? state.acknowledgements.filter((a) => a.packetId !== existingPacket.id)
        : state.acknowledgements

      const updatedRequest: CoverageRequest = {
        ...request,
        status: "packet_prepared",
        packetId,
        revision: newRevision,
      }

      const event = makeEvent(
        scenario,
        shiftId,
        "packet_prepared",
        `Prepared ${packetId} using ${scenario.rulesVersion}.`,
        newRevision,
      )

      const newState: DemoState = {
        ...state,
        revision: newRevision,
        coverageRequests: { ...state.coverageRequests, [shiftId]: updatedRequest },
        dispatchPackets: { ...state.dispatchPackets, [shiftId]: newPacket },
        acknowledgements,
        decisionEvents: [...state.decisionEvents, event],
      }
      return { ok: true, state: newState }
    }

    case "acknowledge_packet": {
      const { shiftId } = command
      const shift = scenario.shifts.find((s) => s.id === shiftId)
      if (!shift) return fail(state, "SHIFT_NOT_FOUND")

      const request = state.coverageRequests[shiftId]
      if (!request) return fail(state, "COVERAGE_REQUEST_NOT_FOUND")
      if (!request.packetId) return fail(state, "PACKET_NOT_FOUND")

      const packet = state.dispatchPackets[shiftId]
      if (!packet || packet.id !== request.packetId) {
        return fail(state, "PACKET_NOT_FOUND")
      }
      if (packet.status === "superseded") return fail(state, "PACKET_SUPERSEDED")

      const alreadyAcknowledged = state.acknowledgements.some(
        (a) => a.packetId === packet.id && a.role === "coordinator",
      )
      if (alreadyAcknowledged) {
        return fail(state, "ACKNOWLEDGEMENT_ALREADY_RECORDED")
      }

      const newRevision = state.revision + 1
      const timestamp = sampleTimestamp(scenario, newRevision)
      const ackId = `ack_${packet.id}_coordinator` as AcknowledgementId

      const newAcknowledgement: Acknowledgement = {
        id: ackId,
        packetId: packet.id,
        shiftId,
        role: "coordinator",
        actorLabel: ACTOR_LABEL,
        acknowledgedAt: timestamp,
        stateRevision: newRevision,
      }

      const updatedPacket: DispatchPacket = {
        ...packet,
        status: "acknowledgement_pending",
        revision: newRevision,
      }

      const updatedRequest: CoverageRequest = {
        ...request,
        status: "acknowledgement_pending",
        revision: newRevision,
      }

      const event = makeEvent(
        scenario,
        shiftId,
        "coordinator_acknowledged",
        "Recorded the sample coordinator acknowledgement in this browser.",
        newRevision,
      )

      const newState: DemoState = {
        ...state,
        revision: newRevision,
        coverageRequests: { ...state.coverageRequests, [shiftId]: updatedRequest },
        dispatchPackets: { ...state.dispatchPackets, [shiftId]: updatedPacket },
        acknowledgements: [...state.acknowledgements, newAcknowledgement],
        decisionEvents: [...state.decisionEvents, event],
      }
      return { ok: true, state: newState }
    }

    default: {
      const exhaustiveCheck: never = command
      throw new Error(`state: unknown command ${JSON.stringify(exhaustiveCheck)}`)
    }
  }
}

// ---------------------------------------------------------------------------
// parseDemoState — validates unknown input against the scenario and schema.
// Returns null rather than partially salvaging corrupt state. Never throws.
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
}

const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/

function isIsoDateTime(value: unknown): value is IsoDateTime {
  return typeof value === "string" && ISO_PATTERN.test(value) && !Number.isNaN(Date.parse(value))
}

export function parseDemoState(scenario: Scenario, value: unknown): DemoState | null {
  try {
    if (!isPlainObject(value)) return null
    if (value.schemaVersion !== DEMO_SCHEMA_VERSION) return null
    if (!isNonNegativeInt(value.revision)) return null
    const stateRevision = value.revision

    const shiftIds = new Set(scenario.shifts.map((s) => s.id))
    const sitePersonIds = new Set(scenario.sitePeople.map((p) => p.id))
    const operatorIds = new Set(scenario.operators.map((o) => o.id))
    const requirementIds = new Set(scenario.qualificationRequirements.map((r) => r.id))
    const evidenceIds = new Set(scenario.qualificationEvidence.map((e) => e.id))
    const moduleIds = new Set(scenario.trainingModules.map((m) => m.id))
    const completionIds = new Set(scenario.trainingCompletions.map((c) => c.id))
    const availabilityWindowIds = new Set(
      scenario.operators.flatMap((o) => o.availability.map((w) => w.id)),
    )
    const checklistItemIds = new Set(scenario.checklistItems.map((c) => c.id))
    const stopWorkRuleIds = new Set(scenario.stopWorkRules.map((r) => r.id))

    // shiftOverrides
    if (!isPlainObject(value.shiftOverrides)) return null
    const shiftOverrides: DemoState["shiftOverrides"] = {}
    for (const [shiftIdKey, raw] of Object.entries(value.shiftOverrides)) {
      if (!shiftIds.has(shiftIdKey as ShiftId)) return null
      if (!isPlainObject(raw)) return null
      if (!sitePersonIds.has(raw.handoffOwnerId as SitePersonId)) return null
      if (!isNonNegativeInt(raw.revision) || raw.revision < 1) return null
      if (raw.revision > stateRevision) return null
      if (!isIsoDateTime(raw.changedAt)) return null
      shiftOverrides[shiftIdKey as ShiftId] = {
        handoffOwnerId: raw.handoffOwnerId as SitePersonId,
        revision: raw.revision as number,
        changedAt: raw.changedAt as IsoDateTime,
      }
    }

    // coverageRequests
    if (!isPlainObject(value.coverageRequests)) return null
    const coverageRequests: DemoState["coverageRequests"] = {}
    const validRequestStatuses: CoverageRequestStatus[] = [
      "created",
      "operator_selected",
      "packet_prepared",
      "acknowledgement_pending",
    ]
    for (const [shiftIdKey, raw] of Object.entries(value.coverageRequests)) {
      if (!shiftIds.has(shiftIdKey as ShiftId)) return null
      if (!isPlainObject(raw)) return null
      if (raw.shiftId !== shiftIdKey) return null
      if (typeof raw.id !== "string" || !raw.id.startsWith(`request_${shiftIdKey}_r`)) {
        return null
      }
      if (
        typeof raw.status !== "string" ||
        !validRequestStatuses.includes(raw.status as CoverageRequestStatus)
      ) {
        return null
      }
      if (!isNonNegativeInt(raw.revision) || raw.revision < 1 || raw.revision > stateRevision) {
        return null
      }
      if (!isIsoDateTime(raw.createdAt)) return null

      const selectedOperatorId = raw.selectedOperatorId
      const selectedAt = raw.selectedAt
      const packetId = raw.packetId

      if (selectedOperatorId !== null && !operatorIds.has(selectedOperatorId as OperatorId)) {
        return null
      }
      if (selectedAt !== null && !isIsoDateTime(selectedAt)) return null
      if (
        packetId !== null &&
        (typeof packetId !== "string" || !packetId.startsWith(`packet_${shiftIdKey}_r`))
      ) {
        return null
      }

      const status = raw.status as CoverageRequestStatus
      const hasSelection = selectedOperatorId !== null && selectedAt !== null
      const hasPacket = packetId !== null

      if (status === "created" && (hasSelection || hasPacket)) return null
      if (status === "operator_selected" && (!hasSelection || hasPacket)) return null
      if (status === "packet_prepared" && (!hasSelection || !hasPacket)) return null
      if (status === "acknowledgement_pending" && (!hasSelection || !hasPacket)) return null

      coverageRequests[shiftIdKey as ShiftId] = {
        id: raw.id as CoverageRequestId,
        shiftId: shiftIdKey as ShiftId,
        status,
        revision: raw.revision as number,
        createdAt: raw.createdAt as IsoDateTime,
        selectedOperatorId: (selectedOperatorId as OperatorId | null) ?? null,
        selectedAt: (selectedAt as IsoDateTime | null) ?? null,
        packetId: (packetId as DispatchPacketId | null) ?? null,
      }
    }

    // dispatchPackets
    if (!isPlainObject(value.dispatchPackets)) return null
    const dispatchPackets: DemoState["dispatchPackets"] = {}
    const validPacketStatuses: DispatchPacketStatus[] = [
      "ready_for_review",
      "acknowledgement_pending",
      "superseded",
    ]
    for (const [shiftIdKey, raw] of Object.entries(value.dispatchPackets)) {
      if (!shiftIds.has(shiftIdKey as ShiftId)) return null
      if (!isPlainObject(raw)) return null
      if (raw.shiftId !== shiftIdKey) return null
      if (typeof raw.id !== "string" || !raw.id.startsWith(`packet_${shiftIdKey}_r`)) {
        return null
      }
      if (
        typeof raw.status !== "string" ||
        !validPacketStatuses.includes(raw.status as DispatchPacketStatus)
      ) {
        return null
      }
      if (!isNonNegativeInt(raw.revision) || raw.revision < 1 || raw.revision > stateRevision) {
        return null
      }
      if (!isIsoDateTime(raw.preparedAt)) return null

      const request = coverageRequests[shiftIdKey as ShiftId]
      if (!request) return null
      if (raw.coverageRequestId !== request.id) return null

      const status = raw.status as DispatchPacketStatus
      const isSuperseded = status === "superseded"

      if (isSuperseded) {
        if (!isIsoDateTime(raw.supersededAt)) return null
        if (!isNonNegativeInt(raw.supersededByStateRevision)) return null
        if (raw.supersededReason !== "handoff_owner_changed" && raw.supersededReason !== "selected_operator_changed") {
          return null
        }
        if (request.packetId === raw.id) return null
      } else {
        if (raw.supersededAt !== null) return null
        if (raw.supersededByStateRevision !== null) return null
        if (raw.supersededReason !== null) return null
        if (request.packetId !== raw.id) return null
      }

      if (!isPlainObject(raw.snapshot)) return null
      const snap = raw.snapshot
      if (!isNonNegativeInt(snap.stateRevision) || snap.stateRevision > stateRevision) {
        return null
      }
      if (snap.shiftId !== shiftIdKey) return null
      if (snap.readinessStatus !== "ready_for_request") return null
      if (!Array.isArray(snap.readinessFindingCodes) || snap.readinessFindingCodes.length !== 0) {
        return null
      }
      if (!sitePersonIds.has(snap.handoffOwnerId as SitePersonId)) return null
      if (!sitePersonIds.has(snap.escalationContactId as SitePersonId)) return null
      if (!operatorIds.has(snap.operatorId as OperatorId)) return null
      if (!Array.isArray(snap.evidenceRefs)) return null
      for (const ref of snap.evidenceRefs) {
        if (!isPlainObject(ref)) return null
        if (!requirementIds.has(ref.requirementId as QualificationRequirementId)) return null
        if (!evidenceIds.has(ref.evidenceId as QualificationEvidenceId)) return null
        if (!isNonNegativeInt(ref.evidenceRevision) || ref.evidenceRevision < 1) return null
      }
      if (!Array.isArray(snap.trainingRefs)) return null
      for (const ref of snap.trainingRefs) {
        if (!isPlainObject(ref)) return null
        if (!moduleIds.has(ref.moduleId as TrainingModuleId)) return null
        if (!completionIds.has(ref.completionId as TrainingCompletionId)) return null
        if (!isNonNegativeInt(ref.moduleRevision) || ref.moduleRevision < 1) return null
        if (!isNonNegativeInt(ref.completionRevision) || ref.completionRevision < 1) return null
      }
      if (!Array.isArray(snap.availabilityWindowIds)) return null
      for (const windowId of snap.availabilityWindowIds) {
        if (!availabilityWindowIds.has(windowId as AvailabilityWindowId)) return null
      }
      if (!Array.isArray(snap.checklistItemIds)) return null
      for (const itemId of snap.checklistItemIds) {
        if (!checklistItemIds.has(itemId as ChecklistItemId)) return null
      }
      if (!Array.isArray(snap.stopWorkRuleIds)) return null
      for (const ruleId of snap.stopWorkRuleIds) {
        if (!stopWorkRuleIds.has(ruleId as StopWorkRuleId)) return null
      }

      dispatchPackets[shiftIdKey as ShiftId] = raw as unknown as DispatchPacket
    }

    // acknowledgements
    if (!Array.isArray(value.acknowledgements)) return null
    const acknowledgements: Acknowledgement[] = []
    const seenAckIds = new Set<string>()
    for (const raw of value.acknowledgements) {
      if (!isPlainObject(raw)) return null
      if (typeof raw.id !== "string" || seenAckIds.has(raw.id)) return null
      seenAckIds.add(raw.id)
      if (!shiftIds.has(raw.shiftId as ShiftId)) return null
      const packet = dispatchPackets[raw.shiftId as ShiftId]
      if (!packet || packet.id !== raw.packetId) return null
      if (raw.role !== "coordinator") return null
      if (raw.actorLabel !== ACTOR_LABEL) return null
      if (!isIsoDateTime(raw.acknowledgedAt)) return null
      if (!isNonNegativeInt(raw.stateRevision) || raw.stateRevision > stateRevision) {
        return null
      }
      acknowledgements.push(raw as unknown as Acknowledgement)
    }

    // decisionEvents
    if (!Array.isArray(value.decisionEvents)) return null
    const decisionEvents: DecisionEvent[] = []
    const seenEventIds = new Set<string>()
    const validEventTypes: DecisionEventType[] = [
      "handoff_owner_assigned",
      "coverage_request_created",
      "operator_selected",
      "packet_prepared",
      "packet_superseded",
      "coordinator_acknowledged",
    ]
    for (const raw of value.decisionEvents) {
      if (!isPlainObject(raw)) return null
      if (typeof raw.id !== "string" || seenEventIds.has(raw.id)) return null
      seenEventIds.add(raw.id)
      if (!shiftIds.has(raw.shiftId as ShiftId)) return null
      if (!validEventTypes.includes(raw.type as DecisionEventType)) return null
      if (raw.actorLabel !== ACTOR_LABEL) return null
      if (typeof raw.summary !== "string" || raw.summary.length === 0) return null
      if (!isIsoDateTime(raw.recordedAt)) return null
      if (!isNonNegativeInt(raw.stateRevision) || raw.stateRevision > stateRevision) {
        return null
      }
      decisionEvents.push(raw as unknown as DecisionEvent)
    }

    return {
      schemaVersion: DEMO_SCHEMA_VERSION,
      revision: stateRevision,
      shiftOverrides,
      coverageRequests,
      dispatchPackets,
      acknowledgements,
      decisionEvents,
    }
  } catch {
    return null
  }
}
