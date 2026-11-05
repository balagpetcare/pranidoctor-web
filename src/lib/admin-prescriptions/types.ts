/** Admin prescription DTOs — mirror backend `prescription-admin.service` responses. */

export type AdminPrescriptionItemDto = {
  id: string;
  medicineName: string;
  dosage: string | null;
  duration: string | null;
  instruction: string | null;
  quantity: string | null;
};

export type AdminPrescriptionSummaryDto = {
  id: string;
  status: string;
  instructions: string | null;
  validUntil: string | null;
  createdAt: string;
  items: AdminPrescriptionItemDto[];
};

export type AdminPrescriptionListItemDto = AdminPrescriptionSummaryDto & {
  serviceRequestId: string;
  animalId: string;
  doctorId: string | null;
  aiTechnicianId: string | null;
  updatedAt: string;
  animal: {
    id: string;
    name: string;
    species: string;
    animalType: string | null;
  };
  doctor: { id: string; displayName: string } | null;
  aiTechnician: { id: string; displayName: string } | null;
  customer: {
    id: string;
    displayName: string;
    phone: string | null;
    email: string | null;
  };
  serviceRequest: {
    id: string;
    status: string;
    serviceType: string;
    submittedAt: string;
  };
};

export type AdminPrescriptionListResponse = {
  prescriptions: AdminPrescriptionListItemDto[];
  total: number;
  limit: number;
  offset: number;
};

export type AdminTreatmentCaseRefDto = {
  id: string;
  status: string;
  chiefComplaint: string | null;
  diagnosis: string | null;
  symptoms: string | null;
  recordedAt: string;
  updatedAt: string;
};

export type AdminPrescriptionDetailDto = {
  prescription: AdminPrescriptionSummaryDto & {
    serviceRequestId: string;
    animalId: string;
    doctorId: string | null;
    aiTechnicianId: string | null;
    updatedAt: string;
  };
  items: AdminPrescriptionItemDto[];
  doctor: { id: string; displayName: string } | null;
  aiTechnician: { id: string; displayName: string } | null;
  patient: {
    id: string;
    displayName: string;
    userId: string;
    phone: string | null;
    email: string | null;
  };
  animal: AdminPrescriptionListItemDto['animal'];
  serviceRequest: {
    id: string;
    status: string;
    serviceType: string;
    submittedAt: string;
    problemOrSymptom: string | null;
    scheduledStart: string | null;
    scheduledEnd: string | null;
  };
  treatmentCases: AdminTreatmentCaseRefDto[];
};
