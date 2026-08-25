// lib/domain/types.ts
// Frozen domain vocabulary and entity shapes for the Teleop Connect demo.
// This file is safe to import from server and client code: no `fs`, no
// `server-only`, no Node-only APIs, no environment variables, and no
// non-deterministic `Date.now()` / `Math.random()`.

// ---------------------------------------------------------------------------
// 1.1 Literal IDs and primitive/status vocabulary
// ---------------------------------------------------------------------------

export type CompanyId = "company_northline" | "company_granite_peak"

export type SiteId = "site_juniper_ridge"
export type SitePersonId = "person_maya_ortiz" | "person_jonah_reed"
export type MachineId = "machine_ex17" | "machine_wl09"
export type ShiftId = "shift_ex17_20260916" | "shift_wl09_20260917"
export type OperatorId =
  | "operator_lena_morales"
  | "operator_darius_kim"
  | "operator_owen_price"

export type MachineCapabilityEvidenceId = "mcap_ex17_rc4" | "mcap_wl09_vx2"

export type QualificationRequirementId =
  | "qreq_rc4_console"
  | "qreq_ax320_rc4_trenching"
  | "qreq_wl90_vx2_stockpile"

export type QualificationEvidenceId =
  | "evid_lena_rc4"
  | "evid_lena_ax320"
  | "evid_darius_rc4"
  | "evid_darius_ax320"
  | "evid_owen_rc4"
  | "evid_owen_ax320"

export type TrainingModuleId = "module_tc_stop_work_v1"
export type TrainingCompletionId =
  | "completion_lena_stop_work"
  | "completion_darius_stop_work"
  | "completion_owen_stop_work"

export type AvailabilityWindowId =
  | "availability_lena_0916"
  | "availability_lena_0917"
  | "availability_darius_0916"
  | "availability_darius_0917"
  | "availability_owen_0916"
  | "availability_owen_0917"

export type ChecklistItemId =
  | "check_contact_channel"
  | "check_task_boundary"
  | "check_exclusion_zone"
  | "check_stop_work_review"

export type StopWorkRuleId =
  | "stop_loss_of_link"
  | "stop_site_owner_call"
  | "stop_unexpected_entry"

export type DecisionEventType =
  | "handoff_owner_assigned"
  | "coverage_request_created"
  | "operator_selected"
  | "packet_prepared"
  | "packet_superseded"
  | "coordinator_acknowledged"

export type CoverageRequestId = `request_${ShiftId}_r${number}`
export type DispatchPacketId = `packet_${ShiftId}_r${number}`
export type AcknowledgementId = `ack_${DispatchPacketId}_coordinator`
export type DecisionEventId = `event_r${number}_${DecisionEventType}`

export type IsoDateTime = string
export type CurrencyCode = "USD"
export type RateUnit = "hour"

export type ShiftLifecycle = "planned" | "cancelled"

export type ReadinessStatus =
  | "not_started"
  | "in_review"
  | "blocked"
  | "conditionally_ready"
  | "ready_for_request"

export type CoverageRequestStatus =
  | "draft"
  | "created"
  | "operator_selected"
  | "packet_prepared"
  | "acknowledgement_pending"
  | "cancelled"

export type DispatchPacketStatus =
  | "draft"
  | "ready_for_review"
  | "acknowledgement_pending"
  | "superseded"

// ---------------------------------------------------------------------------
// 1.2 Exact fixture/entity shape
// ---------------------------------------------------------------------------

export type Verification = {
  status: "verified"
  method: "document_review" | "internal_engineering_review"
  verifierName: string
  verifiedAt: IsoDateTime
}

export type Company = {
  id: CompanyId
  name: string
  kind: "customer" | "operator_supplier"
  invented: true
  revision: number
}

export type Site = {
  id: SiteId
  companyId: CompanyId
  name: string
  locationLabel: string
  timeZone: "America/Los_Angeles"
  revision: number
}

export type SitePerson = {
  id: SitePersonId
  siteId: SiteId
  name: string
  role: "site_operations_lead" | "site_escalation_manager"
  email: string
  phone: string
  revision: number
}

export type MachineCapabilityEvidence = {
  id: MachineCapabilityEvidenceId
  machineId: MachineId
  title: string
  documentNumber: string
  taskCode: "trench_excavation" | "stockpile_rehandle"
  configurationCode: string
  issuedBy: string
  issuedAt: IsoDateTime
  validThrough: IsoDateTime
  verification: Verification
  revision: number
}

export type Machine = {
  id: MachineId
  companyId: CompanyId
  siteId: SiteId
  name: string
  assetTag: string
  equipmentClass: "excavator" | "wheel_loader"
  manufacturer: string
  model: string
  remotePlatform: string
  configurationCode: string
  capabilityEvidenceId: MachineCapabilityEvidenceId
  revision: number
}

export type RequirementScope = {
  equipmentClass: "excavator" | "wheel_loader" | "remote_console"
  manufacturer: string | null
  model: string | null
  remotePlatform: string
  taskCode: "trench_excavation" | "stockpile_rehandle" | null
}

export type QualificationRequirement = {
  id: QualificationRequirementId
  label: string
  evidenceCode:
    | "RC4_CONSOLE_CURRENT"
    | "AX320_RC4_TRENCH_CURRENT"
    | "WL90_VX2_STOCKPILE_CURRENT"
  description: string
  scope: RequirementScope
  revision: number
}

export type Shift = {
  id: ShiftId
  companyId: CompanyId
  siteId: SiteId
  machineId: MachineId
  title: string
  taskCode: "trench_excavation" | "stockpile_rehandle"
  taskDescription: string
  lifecycle: ShiftLifecycle
  startsAt: IsoDateTime
  endsAt: IsoDateTime
  timeZone: "America/Los_Angeles"
  handoffOwnerId: SitePersonId | null
  escalationContactId: SitePersonId
  qualificationRequirementIds: QualificationRequirementId[]
  requiredTrainingModuleIds: TrainingModuleId[]
  checklistItemIds: ChecklistItemId[]
  stopWorkRuleIds: StopWorkRuleId[]
  noMatchNextAction: string
  revision: number
}

export type AvailabilityWindow = {
  id: AvailabilityWindowId
  startsAt: IsoDateTime
  endsAt: IsoDateTime
  revision: number
}

export type ExperienceRecord = {
  equipmentClass: "excavator" | "wheel_loader" | "remote_console"
  model: string | null
  remotePlatform: string
  taskCode: "trench_excavation" | "stockpile_rehandle" | null
  hours: number
  provenance: "operator_supplied_sample"
}

export type Operator = {
  id: OperatorId
  supplierCompanyId: CompanyId
  name: string
  homeBase: string
  requestedRateMinor: number
  currency: CurrencyCode
  rateUnit: RateUnit
  availability: AvailabilityWindow[]
  experience: ExperienceRecord[]
  revision: number
}

export type QualificationEvidence = {
  id: QualificationEvidenceId
  operatorId: OperatorId
  title: string
  evidenceCode:
    | "RC4_CONSOLE_CURRENT"
    | "AX320_RC4_TRENCH_CURRENT"
    | "WL90_VX2_STOCKPILE_CURRENT"
  scope: RequirementScope
  issuerName: string
  documentNumber: string
  issuedAt: IsoDateTime
  expiresAt: IsoDateTime
  verification: Verification
  revision: number
}

export type TrainingModule = {
  id: TrainingModuleId
  title: string
  issuerName: "Teleop Connect product concept"
  durationMinutes: number
  passingScorePercent: number
  revision: number
}

export type TrainingCompletion = {
  id: TrainingCompletionId
  operatorId: OperatorId
  moduleId: TrainingModuleId
  moduleRevision: number
  status: "passed"
  scorePercent: number
  completedAt: IsoDateTime
  revision: number
}

export type ChecklistItem = {
  id: ChecklistItemId
  label: string
  order: number
}

export type StopWorkRule = {
  id: StopWorkRuleId
  label: string
  instruction: string
  order: number
}

export type CalculatorDefaults = {
  scheduledHoursPerMonth: number
  idleHoursPerMonth: number
  staffingAttributablePercent: number
  operationallyCoverablePercent: number
  illustrativeValuePerHourMinor: number
  currency: CurrencyCode
  monthsPerYear: 12
}

export type Scenario = {
  id: "scenario_juniper_ridge_v1"
  label: "Juniper Ridge coverage review"
  scenarioAsOf: "2026-09-15T16:00:00.000Z"
  timeZone: "America/Los_Angeles"
  rulesVersion: "tc-readiness-match/1.0.0"
  companies: Company[]
  sites: Site[]
  sitePeople: SitePerson[]
  machines: Machine[]
  machineCapabilityEvidence: MachineCapabilityEvidence[]
  qualificationRequirements: QualificationRequirement[]
  shifts: Shift[]
  operators: Operator[]
  qualificationEvidence: QualificationEvidence[]
  trainingModules: TrainingModule[]
  trainingCompletions: TrainingCompletion[]
  checklistItems: ChecklistItem[]
  stopWorkRules: StopWorkRule[]
  calculatorDefaults: CalculatorDefaults
}
