ALTER TABLE "Incident"
  ADD COLUMN "bookingId" TEXT,
  ADD COLUMN "title" TEXT,
  ADD COLUMN "adminNotes" TEXT,
  ADD COLUMN "resolution" TEXT,
  ADD COLUMN "resolvedAt" TIMESTAMP(3),
  ADD COLUMN "closedAt" TIMESTAMP(3);
UPDATE "Incident" SET "title" = 'Incident report' WHERE "title" IS NULL;
ALTER TABLE "Incident" ALTER COLUMN "title" SET NOT NULL;

DROP INDEX IF EXISTS "Incident_reporterId_status_idx";
DROP INDEX IF EXISTS "Incident_assignedToId_status_idx";
CREATE INDEX "Incident_bookingId_idx" ON "Incident"("bookingId");
CREATE INDEX "Incident_status_priority_idx" ON "Incident"("status", "priority");
CREATE INDEX "Incident_reporterId_idx" ON "Incident"("reporterId");
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "IncidentAttachment" (
  "id" TEXT NOT NULL,
  "incidentId" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "originalName" TEXT,
  "mimeType" TEXT,
  "fileSize" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "IncidentAttachment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "IncidentAttachment_incidentId_idx" ON "IncidentAttachment"("incidentId");
ALTER TABLE "IncidentAttachment" ADD CONSTRAINT "IncidentAttachment_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "IncidentHistory" (
  "id" TEXT NOT NULL,
  "incidentId" TEXT NOT NULL,
  "actorId" TEXT,
  "fromStatus" "IncidentStatus",
  "toStatus" "IncidentStatus" NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "IncidentHistory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "IncidentHistory_incidentId_createdAt_idx" ON "IncidentHistory"("incidentId", "createdAt");
CREATE INDEX "IncidentHistory_actorId_idx" ON "IncidentHistory"("actorId");
ALTER TABLE "IncidentHistory" ADD CONSTRAINT "IncidentHistory_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;
