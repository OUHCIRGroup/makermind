-- AlterTable: add participantId to Message
ALTER TABLE "Message" ADD COLUMN "participantId" TEXT;

-- CreateTable: LibrarianSession
CREATE TABLE "LibrarianSession" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "librarianId" TEXT NOT NULL,
    "activityId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "LibrarianSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Participant
CREATE TABLE "Participant" (
    "id" TEXT NOT NULL,
    "participantCode" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "librarianSessionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Participant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LibrarianSession_code_key" ON "LibrarianSession"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Participant_participantCode_key" ON "Participant"("participantCode");

-- AddForeignKey: LibrarianSession -> Librarian
ALTER TABLE "LibrarianSession" ADD CONSTRAINT "LibrarianSession_librarianId_fkey"
    FOREIGN KEY ("librarianId") REFERENCES "Librarian"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: LibrarianSession -> Activity
ALTER TABLE "LibrarianSession" ADD CONSTRAINT "LibrarianSession_activityId_fkey"
    FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: Participant -> LibrarianSession
ALTER TABLE "Participant" ADD CONSTRAINT "Participant_librarianSessionId_fkey"
    FOREIGN KEY ("librarianSessionId") REFERENCES "LibrarianSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Message -> Participant
ALTER TABLE "Message" ADD CONSTRAINT "Message_participantId_fkey"
    FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
