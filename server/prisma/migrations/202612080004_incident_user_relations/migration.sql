CREATE TABLE "Incident" (
  "id" TEXT NOT NULL,
  "reporterId" TEXT NOT NULL,
  "assignedToId" TEXT,
  "type" "IncidentType" NOT NULL,
  "status" "IncidentStatus" NOT NULL DEFAULT 'OPEN',
  "priority" "IncidentPriority" NOT NULL DEFAULT 'MEDIUM',
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Incident_reporterId_status_idx" ON "Incident"("reporterId", "status");
CREATE INDEX "Incident_assignedToId_status_idx" ON "Incident"("assignedToId", "status");
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
