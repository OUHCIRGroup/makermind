CREATE TABLE "BroadcastNote" (
    "id" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "librarianSessionId" TEXT NOT NULL,
    "librarianId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BroadcastNote_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "BroadcastNote" ADD CONSTRAINT "BroadcastNote_librarianSessionId_fkey"
    FOREIGN KEY ("librarianSessionId") REFERENCES "LibrarianSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "BroadcastNote" ADD CONSTRAINT "BroadcastNote_librarianId_fkey"
    FOREIGN KEY ("librarianId") REFERENCES "Librarian"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
