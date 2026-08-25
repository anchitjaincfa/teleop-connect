// lib/data/fixtures.ts
// The literal, frozen seed data for the Teleop Connect demo (codex-round4.md
// section 3). All names, organizations, document numbers, contact details,
// locations, and operational facts are invented. This file is safe to import
// from both server and client code.

import type { CalculatorResult } from "../domain/calculator"
import type { EligibilityReasonCode } from "../domain/matching"
import type { ReadinessFindingCode } from "../domain/readiness"
import type { OperatorId, ReadinessStatus, Scenario, ShiftId } from "../domain/types"

export const scenario: Scenario = {
  id: "scenario_juniper_ridge_v1",
  label: "Juniper Ridge coverage review",
  scenarioAsOf: "2026-09-15T16:00:00.000Z",
  timeZone: "America/Los_Angeles",
  rulesVersion: "tc-readiness-match/1.0.0",

  companies: [
    {
      id: "company_northline",
      name: "Northline Aggregate Works",
      kind: "customer",
      invented: true,
      revision: 3,
    },
    {
      id: "company_granite_peak",
      name: "Granite Peak Operator Services",
      kind: "operator_supplier",
      invented: true,
      revision: 2,
    },
  ],

  sites: [
    {
      id: "site_juniper_ridge",
      companyId: "company_northline",
      name: "Juniper Ridge Quarry",
      locationLabel: "Washoe County, Nevada · invented sample site",
      timeZone: "America/Los_Angeles",
      revision: 4,
    },
  ],

  sitePeople: [
    {
      id: "person_maya_ortiz",
      siteId: "site_juniper_ridge",
      name: "Maya Ortiz",
      role: "site_operations_lead",
      email: "maya.ortiz@example.test",
      phone: "+1 775-555-0142",
      revision: 2,
    },
    {
      id: "person_jonah_reed",
      siteId: "site_juniper_ridge",
      name: "Jonah Reed",
      role: "site_escalation_manager",
      email: "jonah.reed@example.test",
      phone: "+1 775-555-0188",
      revision: 3,
    },
  ],

  machines: [
    {
      id: "machine_ex17",
      companyId: "company_northline",
      siteId: "site_juniper_ridge",
      name: "EX-17 · Asterion AX-320 excavator",
      assetTag: "EX-17",
      equipmentClass: "excavator",
      manufacturer: "Asterion Equipment",
      model: "AX-320",
      remotePlatform: "RelayCore RC-4",
      configurationCode: "AX320-RC4-2026.3",
      capabilityEvidenceId: "mcap_ex17_rc4",
      revision: 7,
    },
    {
      id: "machine_wl09",
      companyId: "company_northline",
      siteId: "site_juniper_ridge",
      name: "WL-09 · Asterion WL-90 wheel loader",
      assetTag: "WL-09",
      equipmentClass: "wheel_loader",
      manufacturer: "Asterion Equipment",
      model: "WL-90",
      remotePlatform: "VectorSeat VX-2",
      configurationCode: "WL90-VX2-2026.2",
      capabilityEvidenceId: "mcap_wl09_vx2",
      revision: 5,
    },
  ],

  machineCapabilityEvidence: [
    {
      id: "mcap_ex17_rc4",
      machineId: "machine_ex17",
      title: "Remote-task configuration record · EX-17 trench excavation",
      documentNumber: "NAW-FE-EX17-026",
      taskCode: "trench_excavation",
      configurationCode: "AX320-RC4-2026.3",
      issuedBy: "Northline Aggregate Works · Fleet engineering",
      issuedAt: "2026-03-10T18:00:00.000Z",
      validThrough: "2027-03-31T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "internal_engineering_review",
        verifierName: "Priya Nanduri · Northline fleet engineering",
        verifiedAt: "2026-09-12T19:30:00.000Z",
      },
      revision: 3,
    },
    {
      id: "mcap_wl09_vx2",
      machineId: "machine_wl09",
      title: "Remote-task configuration record · WL-09 stockpile rehandle",
      documentNumber: "NAW-FE-WL09-018",
      taskCode: "stockpile_rehandle",
      configurationCode: "WL90-VX2-2026.2",
      issuedBy: "Northline Aggregate Works · Fleet engineering",
      issuedAt: "2026-04-18T17:00:00.000Z",
      validThrough: "2027-04-30T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "internal_engineering_review",
        verifierName: "Priya Nanduri · Northline fleet engineering",
        verifiedAt: "2026-09-12T20:00:00.000Z",
      },
      revision: 2,
    },
  ],

  qualificationRequirements: [
    {
      id: "qreq_rc4_console",
      label: "RelayCore RC-4 console competency record",
      evidenceCode: "RC4_CONSOLE_CURRENT",
      description:
        "Current employer-issued sample competency record for the RC-4 console.",
      scope: {
        equipmentClass: "remote_console",
        manufacturer: null,
        model: null,
        remotePlatform: "RelayCore RC-4",
        taskCode: null,
      },
      revision: 1,
    },
    {
      id: "qreq_ax320_rc4_trenching",
      label: "AX-320 / RC-4 trench-excavation competency record",
      evidenceCode: "AX320_RC4_TRENCH_CURRENT",
      description:
        "Current machine- and task-specific sample competency record.",
      scope: {
        equipmentClass: "excavator",
        manufacturer: "Asterion Equipment",
        model: "AX-320",
        remotePlatform: "RelayCore RC-4",
        taskCode: "trench_excavation",
      },
      revision: 2,
    },
    {
      id: "qreq_wl90_vx2_stockpile",
      label: "WL-90 / VX-2 stockpile-rehandle competency record",
      evidenceCode: "WL90_VX2_STOCKPILE_CURRENT",
      description:
        "Current machine- and task-specific sample competency record.",
      scope: {
        equipmentClass: "wheel_loader",
        manufacturer: "Asterion Equipment",
        model: "WL-90",
        remotePlatform: "VectorSeat VX-2",
        taskCode: "stockpile_rehandle",
      },
      revision: 1,
    },
  ],

  shifts: [
    {
      id: "shift_ex17_20260916",
      companyId: "company_northline",
      siteId: "site_juniper_ridge",
      machineId: "machine_ex17",
      title: "North cut drainage trench · Day shift",
      taskCode: "trench_excavation",
      taskDescription:
        "Excavate and trim 42 metres of drainage trench within the marked north-cut work boundary.",
      lifecycle: "planned",
      startsAt: "2026-09-16T14:00:00.000Z",
      endsAt: "2026-09-16T22:00:00.000Z",
      timeZone: "America/Los_Angeles",
      handoffOwnerId: null,
      escalationContactId: "person_jonah_reed",
      qualificationRequirementIds: ["qreq_rc4_console", "qreq_ax320_rc4_trenching"],
      requiredTrainingModuleIds: ["module_tc_stop_work_v1"],
      checklistItemIds: [
        "check_contact_channel",
        "check_task_boundary",
        "check_exclusion_zone",
        "check_stop_work_review",
      ],
      stopWorkRuleIds: [
        "stop_loss_of_link",
        "stop_site_owner_call",
        "stop_unexpected_entry",
      ],
      noMatchNextAction:
        "Request manual sourcing for an operator with current AX-320 / RC-4 trench evidence.",
      revision: 6,
    },
    {
      id: "shift_wl09_20260917",
      companyId: "company_northline",
      siteId: "site_juniper_ridge",
      machineId: "machine_wl09",
      title: "West stockpile rehandle · Day shift",
      taskCode: "stockpile_rehandle",
      taskDescription:
        "Rehandle screened aggregate between the west stockpile and marked load-out lane.",
      lifecycle: "planned",
      startsAt: "2026-09-17T15:00:00.000Z",
      endsAt: "2026-09-17T23:00:00.000Z",
      timeZone: "America/Los_Angeles",
      handoffOwnerId: "person_maya_ortiz",
      escalationContactId: "person_jonah_reed",
      qualificationRequirementIds: ["qreq_wl90_vx2_stockpile"],
      requiredTrainingModuleIds: ["module_tc_stop_work_v1"],
      checklistItemIds: [
        "check_contact_channel",
        "check_task_boundary",
        "check_exclusion_zone",
        "check_stop_work_review",
      ],
      stopWorkRuleIds: [
        "stop_loss_of_link",
        "stop_site_owner_call",
        "stop_unexpected_entry",
      ],
      noMatchNextAction:
        "Obtain and review current WL-90 / VX-2 stockpile evidence for Darius Kim, or manually source another operator; do not prepare a packet until evidence is current.",
      revision: 3,
    },
  ],

  operators: [
    {
      id: "operator_lena_morales",
      supplierCompanyId: "company_granite_peak",
      name: "Lena Morales",
      homeBase: "Boise, Idaho",
      requestedRateMinor: 9600,
      currency: "USD",
      rateUnit: "hour",
      revision: 4,
      availability: [
        {
          id: "availability_lena_0916",
          startsAt: "2026-09-16T13:00:00.000Z",
          endsAt: "2026-09-16T23:00:00.000Z",
          revision: 1,
        },
        {
          id: "availability_lena_0917",
          startsAt: "2026-09-17T14:00:00.000Z",
          endsAt: "2026-09-18T00:00:00.000Z",
          revision: 1,
        },
      ],
      experience: [
        {
          equipmentClass: "excavator",
          model: "AX-320",
          remotePlatform: "RelayCore RC-4",
          taskCode: "trench_excavation",
          hours: 1240,
          provenance: "operator_supplied_sample",
        },
        {
          equipmentClass: "remote_console",
          model: null,
          remotePlatform: "RelayCore RC-4",
          taskCode: null,
          hours: 2100,
          provenance: "operator_supplied_sample",
        },
        {
          equipmentClass: "wheel_loader",
          model: "WL-90",
          remotePlatform: "VectorSeat VX-2",
          taskCode: "stockpile_rehandle",
          hours: 160,
          provenance: "operator_supplied_sample",
        },
      ],
    },
    {
      id: "operator_darius_kim",
      supplierCompanyId: "company_granite_peak",
      name: "Darius Kim",
      homeBase: "Salt Lake City, Utah",
      requestedRateMinor: 9000,
      currency: "USD",
      rateUnit: "hour",
      revision: 5,
      availability: [
        {
          id: "availability_darius_0916",
          startsAt: "2026-09-16T14:00:00.000Z",
          endsAt: "2026-09-16T23:30:00.000Z",
          revision: 1,
        },
        {
          id: "availability_darius_0917",
          startsAt: "2026-09-17T14:00:00.000Z",
          endsAt: "2026-09-18T00:30:00.000Z",
          revision: 1,
        },
      ],
      experience: [
        {
          equipmentClass: "excavator",
          model: "AX-320",
          remotePlatform: "RelayCore RC-4",
          taskCode: "trench_excavation",
          hours: 980,
          provenance: "operator_supplied_sample",
        },
        {
          equipmentClass: "remote_console",
          model: null,
          remotePlatform: "RelayCore RC-4",
          taskCode: null,
          hours: 1760,
          provenance: "operator_supplied_sample",
        },
        {
          equipmentClass: "wheel_loader",
          model: "WL-90",
          remotePlatform: "VectorSeat VX-2",
          taskCode: "stockpile_rehandle",
          hours: 420,
          provenance: "operator_supplied_sample",
        },
      ],
    },
    {
      id: "operator_owen_price",
      supplierCompanyId: "company_granite_peak",
      name: "Owen Price",
      homeBase: "Flagstaff, Arizona",
      requestedRateMinor: 8600,
      currency: "USD",
      rateUnit: "hour",
      revision: 6,
      availability: [
        {
          id: "availability_owen_0916",
          startsAt: "2026-09-16T13:30:00.000Z",
          endsAt: "2026-09-16T23:30:00.000Z",
          revision: 1,
        },
        {
          id: "availability_owen_0917",
          startsAt: "2026-09-17T14:30:00.000Z",
          endsAt: "2026-09-18T00:30:00.000Z",
          revision: 1,
        },
      ],
      experience: [
        {
          equipmentClass: "excavator",
          model: "AX-320",
          remotePlatform: "RelayCore RC-4",
          taskCode: "trench_excavation",
          hours: 1680,
          provenance: "operator_supplied_sample",
        },
        {
          equipmentClass: "remote_console",
          model: null,
          remotePlatform: "RelayCore RC-4",
          taskCode: null,
          hours: 2450,
          provenance: "operator_supplied_sample",
        },
        {
          equipmentClass: "wheel_loader",
          model: "WL-90",
          remotePlatform: "VectorSeat VX-2",
          taskCode: "stockpile_rehandle",
          hours: 610,
          provenance: "operator_supplied_sample",
        },
      ],
    },
  ],

  qualificationEvidence: [
    {
      id: "evid_lena_rc4",
      operatorId: "operator_lena_morales",
      title: "RC-4 console competency record · Lena Morales",
      evidenceCode: "RC4_CONSOLE_CURRENT",
      scope: {
        equipmentClass: "remote_console",
        manufacturer: null,
        model: null,
        remotePlatform: "RelayCore RC-4",
        taskCode: null,
      },
      issuerName: "Granite Peak Operator Services · Competency program",
      documentNumber: "GPOS-RC4-1182",
      issuedAt: "2025-02-14T17:00:00.000Z",
      expiresAt: "2027-02-14T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "document_review",
        verifierName: "Samira Cole · Teleop Connect sample review desk",
        verifiedAt: "2026-09-10T17:15:00.000Z",
      },
      revision: 2,
    },
    {
      id: "evid_lena_ax320",
      operatorId: "operator_lena_morales",
      title: "AX-320 / RC-4 trench competency record · Lena Morales",
      evidenceCode: "AX320_RC4_TRENCH_CURRENT",
      scope: {
        equipmentClass: "excavator",
        manufacturer: "Asterion Equipment",
        model: "AX-320",
        remotePlatform: "RelayCore RC-4",
        taskCode: "trench_excavation",
      },
      issuerName: "Granite Peak Operator Services · Competency program",
      documentNumber: "GPOS-AX320-0774",
      issuedAt: "2026-05-01T16:00:00.000Z",
      expiresAt: "2027-05-01T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "document_review",
        verifierName: "Samira Cole · Teleop Connect sample review desk",
        verifiedAt: "2026-09-10T17:30:00.000Z",
      },
      revision: 3,
    },
    {
      id: "evid_darius_rc4",
      operatorId: "operator_darius_kim",
      title: "RC-4 console competency record · Darius Kim",
      evidenceCode: "RC4_CONSOLE_CURRENT",
      scope: {
        equipmentClass: "remote_console",
        manufacturer: null,
        model: null,
        remotePlatform: "RelayCore RC-4",
        taskCode: null,
      },
      issuerName: "Granite Peak Operator Services · Competency program",
      documentNumber: "GPOS-RC4-1049",
      issuedAt: "2024-12-08T18:00:00.000Z",
      expiresAt: "2026-12-08T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "document_review",
        verifierName: "Samira Cole · Teleop Connect sample review desk",
        verifiedAt: "2026-09-09T18:00:00.000Z",
      },
      revision: 2,
    },
    {
      id: "evid_darius_ax320",
      operatorId: "operator_darius_kim",
      title: "AX-320 / RC-4 trench competency record · Darius Kim",
      evidenceCode: "AX320_RC4_TRENCH_CURRENT",
      scope: {
        equipmentClass: "excavator",
        manufacturer: "Asterion Equipment",
        model: "AX-320",
        remotePlatform: "RelayCore RC-4",
        taskCode: "trench_excavation",
      },
      issuerName: "Granite Peak Operator Services · Competency program",
      documentNumber: "GPOS-AX320-0681",
      issuedAt: "2025-12-19T17:00:00.000Z",
      expiresAt: "2026-12-19T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "document_review",
        verifierName: "Samira Cole · Teleop Connect sample review desk",
        verifiedAt: "2026-09-09T18:20:00.000Z",
      },
      revision: 4,
    },
    {
      id: "evid_owen_rc4",
      operatorId: "operator_owen_price",
      title: "RC-4 console competency record · Owen Price",
      evidenceCode: "RC4_CONSOLE_CURRENT",
      scope: {
        equipmentClass: "remote_console",
        manufacturer: null,
        model: null,
        remotePlatform: "RelayCore RC-4",
        taskCode: null,
      },
      issuerName: "Granite Peak Operator Services · Competency program",
      documentNumber: "GPOS-RC4-0913",
      issuedAt: "2025-01-20T17:00:00.000Z",
      expiresAt: "2027-01-20T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "document_review",
        verifierName: "Samira Cole · Teleop Connect sample review desk",
        verifiedAt: "2026-08-20T16:00:00.000Z",
      },
      revision: 3,
    },
    {
      id: "evid_owen_ax320",
      operatorId: "operator_owen_price",
      title: "AX-320 / RC-4 trench competency record · Owen Price",
      evidenceCode: "AX320_RC4_TRENCH_CURRENT",
      scope: {
        equipmentClass: "excavator",
        manufacturer: "Asterion Equipment",
        model: "AX-320",
        remotePlatform: "RelayCore RC-4",
        taskCode: "trench_excavation",
      },
      issuerName: "Granite Peak Operator Services · Competency program",
      documentNumber: "GPOS-AX320-0527",
      issuedAt: "2025-09-14T16:00:00.000Z",
      expiresAt: "2026-09-14T23:59:59.000Z",
      verification: {
        status: "verified",
        method: "document_review",
        verifierName: "Samira Cole · Teleop Connect sample review desk",
        verifiedAt: "2026-08-20T16:20:00.000Z",
      },
      revision: 5,
    },
  ],

  trainingModules: [
    {
      id: "module_tc_stop_work_v1",
      title: "Teleop Connect sample · Stop-work and escalation handoff",
      issuerName: "Teleop Connect product concept",
      durationMinutes: 18,
      passingScorePercent: 80,
      revision: 1,
    },
  ],

  trainingCompletions: [
    {
      id: "completion_lena_stop_work",
      operatorId: "operator_lena_morales",
      moduleId: "module_tc_stop_work_v1",
      moduleRevision: 1,
      status: "passed",
      scorePercent: 92,
      completedAt: "2026-08-20T18:00:00.000Z",
      revision: 1,
    },
    {
      id: "completion_darius_stop_work",
      operatorId: "operator_darius_kim",
      moduleId: "module_tc_stop_work_v1",
      moduleRevision: 1,
      status: "passed",
      scorePercent: 88,
      completedAt: "2026-08-22T17:30:00.000Z",
      revision: 1,
    },
    {
      id: "completion_owen_stop_work",
      operatorId: "operator_owen_price",
      moduleId: "module_tc_stop_work_v1",
      moduleRevision: 1,
      status: "passed",
      scorePercent: 96,
      completedAt: "2026-08-19T19:00:00.000Z",
      revision: 1,
    },
  ],

  checklistItems: [
    {
      id: "check_contact_channel",
      label:
        "Confirm the site handoff owner, escalation contact, and agreed communication channel.",
      order: 1,
    },
    {
      id: "check_task_boundary",
      label:
        "Review the machine configuration, task scope, and marked work boundary.",
      order: 2,
    },
    {
      id: "check_exclusion_zone",
      label:
        "Confirm the site owner has established and checked the applicable exclusion zone.",
      order: 3,
    },
    {
      id: "check_stop_work_review",
      label:
        "Review stop-work conditions and the site/OEM safe-state procedure before any operating authorization.",
      order: 4,
    },
  ],

  stopWorkRules: [
    {
      id: "stop_loss_of_link",
      label: "Loss of control, video, or required communications",
      instruction:
        "Stop remote action, follow the customer/OEM safe-state procedure, and contact Jonah Reed.",
      order: 1,
    },
    {
      id: "stop_site_owner_call",
      label: "Site handoff owner calls stop",
      instruction:
        "Stop immediately and wait for the site handoff owner to clear a restart under the customer's procedure.",
      order: 2,
    },
    {
      id: "stop_unexpected_entry",
      label: "Unexpected person, vehicle, or equipment enters the marked boundary",
      instruction:
        "Stop remote action and do not resume until the site owner confirms the boundary is clear.",
      order: 3,
    },
  ],

  calculatorDefaults: {
    scheduledHoursPerMonth: 160,
    idleHoursPerMonth: 42,
    staffingAttributablePercent: 40,
    operationallyCoverablePercent: 75,
    illustrativeValuePerHourMinor: 28500,
    currency: "USD",
    monthsPerYear: 12,
  },
}

export type ScenarioExpectations = {
  initialReadinessByShift: Record<ShiftId, ReadinessStatus>
  initialFindingCodesByShift: Record<ShiftId, ReadinessFindingCode[]>
  remediatedShiftId: "shift_ex17_20260916"
  remediationOwnerId: "person_maya_ortiz"
  remediatedReadiness: "ready_for_request"
  eligibleOperatorIdsByShift: Record<ShiftId, OperatorId[]>
  ineligibleReasonCodesByShift: Record<
    ShiftId,
    Partial<Record<OperatorId, EligibilityReasonCode[]>>
  >
  calculatorResult: CalculatorResult
}

export const scenarioExpectations: ScenarioExpectations = {
  initialReadinessByShift: {
    shift_ex17_20260916: "blocked",
    shift_wl09_20260917: "ready_for_request",
  },
  initialFindingCodesByShift: {
    shift_ex17_20260916: ["HANDOFF_OWNER_MISSING"],
    shift_wl09_20260917: [],
  },
  remediatedShiftId: "shift_ex17_20260916",
  remediationOwnerId: "person_maya_ortiz",
  remediatedReadiness: "ready_for_request",
  eligibleOperatorIdsByShift: {
    shift_ex17_20260916: ["operator_lena_morales", "operator_darius_kim"],
    shift_wl09_20260917: [],
  },
  ineligibleReasonCodesByShift: {
    shift_ex17_20260916: {
      operator_owen_price: ["REQUIRED_EVIDENCE_EXPIRED"],
    },
    shift_wl09_20260917: {
      operator_lena_morales: ["REQUIRED_EVIDENCE_MISSING"],
      operator_darius_kim: ["REQUIRED_EVIDENCE_MISSING"],
      operator_owen_price: ["REQUIRED_EVIDENCE_MISSING"],
    },
  },
  calculatorResult: {
    potentiallyAddressableHoursPerMonth: 12.6,
    illustrativeValuePerMonthMinor: 359100,
    illustrativeValuePerYearMinor: 4309200,
    currency: "USD",
  },
}
