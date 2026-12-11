CREATE TABLE "IncidentResponse" (
  "id" TEXT NOT NULL,
  "incidentId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "IncidentResponse_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "IncidentResponse_message_check" CHECK (char_length("message") BETWEEN 1 AND 5000)
);

CREATE INDEX "IncidentResponse_incidentId_createdAt_idx"
ON "IncidentResponse"("incidentId", "createdAt");

CREATE INDEX "IncidentResponse_authorId_idx" ON "IncidentResponse"("authorId");

ALTER TABLE "IncidentResponse" ADD CONSTRAINT "IncidentResponse_incidentId_fkey"
FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "IncidentResponse" ADD CONSTRAINT "IncidentResponse_authorId_fkey"
FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
